// src/app/api/contact/route.ts
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, company, phone, service, target, message, consent, honeypot } = body;

    // Honeypot antispam check
    if (honeypot && String(honeypot).trim().length > 0) {
      return Response.json({ success: true, message: 'Message received.' });
    }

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

    // Log received inquiry
    console.log('[Contact Inquiry Received]', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: company ? String(company).trim() : 'N/A',
      phone: phone ? String(phone).trim() : 'N/A',
      service: service || 'General',
      target: target ? String(target).trim() : 'N/A',
      receivedAt: new Date().toISOString(),
    });

    return Response.json({
      success: true,
      message: 'Thank you for reaching out! Our security engineering team will review your inquiry and respond within 4 business hours.',
    });
  } catch {
    return Response.json(
      { error: 'An unexpected error occurred while submitting your message. Please email info@rivedix.com directly.' },
      { status: 500 }
    );
  }
}
