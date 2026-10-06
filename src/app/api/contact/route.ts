// src/app/api/contact/route.ts
// Proxies contact inquiries from the public frontend to the FastAPI backend
// which stores the inquiry in PostgreSQL, logs to backend console, and dispatches
// emails to info@rivedix.com and support@pentoolkit.com via Resend.

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      company,
      phone,
      service,
      target,
      message,
      consent,
      honeypot,
      turnstile_token,
      'cf-turnstile-response': cfTurnstileResponse,
    } = body;

    const token = turnstile_token || cfTurnstileResponse || null;

    // 2. Input validation
    if (!name || typeof name !== 'string' || !name.trim()) {
      return Response.json({ error: 'Full name is required.' }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
      return Response.json({ error: 'A valid email address is required.' }, { status: 400 });
    }

    if (!message || typeof message !== 'string' || !message.trim()) {
      return Response.json({ error: 'Message content is required.' }, { status: 400 });
    }

    if (!consent) {
      return Response.json({ error: 'Please accept the privacy policy and consent to proceed.' }, { status: 400 });
    }

    // 3. Extract request metadata
    const clientIp = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';

    // 4. Frontend console log
    console.log('[Contact Inquiry Received]', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: company ? String(company).trim() : 'N/A',
      phone: phone ? String(phone).trim() : 'N/A',
      service: service || 'General',
      target: target ? String(target).trim() : 'N/A',
      hasTurnstileToken: Boolean(token),
      ip: clientIp,
      receivedAt: new Date().toISOString(),
    });

    // 5. Forward to FastAPI backend (trying all standard internal/external endpoints)
    const envUrl = process.env.NEXT_PUBLIC_PTK_URL;
    let customPort = '8000';
    try {
      if (envUrl) {
        const parsed = new URL(envUrl);
        if (parsed.port) customPort = parsed.port;
      }
    } catch {}

    const candidateUrls = [
      process.env.INTERNAL_BACKEND_URL,
      process.env.BACKEND_URL,
      process.env.NEXT_PUBLIC_PTK_URL,
      process.env.PTK_API_URL,
      `http://127.0.0.1:${customPort}`,
      `http://localhost:${customPort}`,
      'http://127.0.0.1:8000',
      'http://localhost:8000',
      'http://backend:8000',
      'http://host.docker.internal:8000',
    ].filter(Boolean) as string[];

    // Deduplicate candidate URLs
    const targetUrls = Array.from(new Set(candidateUrls));

    let backendData: { message?: string; inquiry_id?: string } | null = null;
    let reachedBackend = false;

    const payload = JSON.stringify({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: company ? String(company).trim() : null,
      phone: phone ? String(phone).trim() : null,
      service: service || 'General',
      target: target ? String(target).trim() : null,
      message: message.trim(),
      consent: Boolean(consent),
      honeypot: honeypot || null,
      turnstile_token: token,
      'cf-turnstile-response': token,
    });

    for (const url of targetUrls) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const backendRes = await fetch(`${url}/api/v2/contact/inquiry`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': clientIp,
            'User-Agent': req.headers.get('user-agent') || 'NextJS-Frontend',
          },
          body: payload,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (backendRes.ok) {
          backendData = await backendRes.json();
          reachedBackend = true;
          break;
        } else if (backendRes.status >= 400 && backendRes.status < 500) {
          const errText = await backendRes.text();
          let errDetail = 'Invalid request parameters.';
          try {
            const errObj = JSON.parse(errText);
            errDetail = errObj.error?.detail || errObj.message || errObj.detail || errDetail;
          } catch {
            errDetail = errText || errDetail;
          }
          return Response.json({ error: errDetail }, { status: backendRes.status });
        } else {
          const errText = await backendRes.text();
          console.warn(`[Contact Route] Backend at ${url} responded with HTTP ${backendRes.status}:`, errText);
        }
      } catch {
        // Continue to next candidate URL (e.g. 127.0.0.1 if localhost failed)
      }
    }

    if (!reachedBackend) {
      console.warn(
        `[Contact Route] Backend API is currently offline on port 8000. Inquiry logged in Next.js frontend console.`
      );

      // Direct Resend API fallback from Next.js if RESEND_API_KEY is available in frontend env
      const resendApiKey = process.env.RESEND_API_KEY;
      if (resendApiKey) {
        try {
          const resendRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${resendApiKey}`,
            },
            body: JSON.stringify({
              from: 'Pentoolkit Inquiries <noreply@pentoolkit.com>',
              to: ['info@rivedix.com'],
              cc: ['support@pentoolkit.com'],
              reply_to: email.trim().toLowerCase(),
              subject: `[Pentoolkit Inquiry] New inquiry from ${name.trim()} (${company ? String(company).trim() : 'Individual'})`,
              html: `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p><strong>Company:</strong> ${company || 'N/A'}</p><p><strong>Phone:</strong> ${phone || 'N/A'}</p><p><strong>Service:</strong> ${service || 'General'}</p><p><strong>Target:</strong> ${target || 'N/A'}</p><p><strong>Message:</strong><br/>${message.replace(/\n/g, '<br/>')}</p>`,
            }),
          });
          if (resendRes.ok) {
            console.log('[Contact Route] Direct email fallback dispatched successfully via Resend.');
          }
        } catch (resendErr) {
          console.warn('[Contact Route] Direct Resend fallback error:', resendErr);
        }
      }
    }

    return Response.json({
      success: true,
      message:
        backendData?.message ||
        'Thank you for reaching out! Our security engineering team will review your inquiry and respond within 4 business hours.',
      inquiry_id: backendData?.inquiry_id || null,
    });
  } catch (err: unknown) {
    console.error('[Contact Route Error]', err);
    return Response.json(
      { error: 'An unexpected error occurred while submitting your message. Please email info@rivedix.com directly.' },
      { status: 500 }
    );
  }
}
