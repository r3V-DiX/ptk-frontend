// src/app/api/contact/route.ts
// Proxies contact inquiries from the public frontend to the FastAPI backend
// which stores the inquiry in PostgreSQL, logs to backend console, and dispatches
// emails to info@rivedix.com and support@pentoolkit.com via Resend.

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, company, phone, service, target, message, consent, honeypot } = body;

    // 1. Bot check
    if (honeypot && String(honeypot).trim().length > 0) {
      return Response.json({ success: true, message: 'Message received.' });
    }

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
      ip: clientIp,
      receivedAt: new Date().toISOString(),
    });

    // 5. Forward to FastAPI backend
    const backendUrl = process.env.NEXT_PUBLIC_PTK_URL || 'http://localhost:8000';
    let backendData: { message?: string; inquiry_id?: string } | null = null;

    try {
      const backendRes = await fetch(`${backendUrl}/api/v1/contact/inquiry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': clientIp,
          'User-Agent': req.headers.get('user-agent') || 'NextJS-Frontend',
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          company: company ? String(company).trim() : null,
          phone: phone ? String(phone).trim() : null,
          service: service || 'General',
          target: target ? String(target).trim() : null,
          message: message.trim(),
          consent: Boolean(consent),
          honeypot: honeypot || null,
        }),
      });

      if (backendRes.ok) {
        backendData = await backendRes.json();
      } else {
        const errText = await backendRes.text();
        console.warn('[Contact Route] Backend responded with non-200:', backendRes.status, errText);
      }
    } catch (fetchErr) {
      console.warn('[Contact Route] Could not reach backend API at', backendUrl, fetchErr);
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
