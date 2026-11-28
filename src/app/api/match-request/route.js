import { Resend } from "resend";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../../../firebase";

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

export async function POST(request) {
  try {
    const body = await request.json();
    const userName = typeof body?.userName === "string" ? body.userName.trim() : "";
    const userEmail = typeof body?.userEmail === "string" ? body.userEmail.trim() : "";
    const userPhone = typeof body?.userPhone === "string" ? body.userPhone.trim() : "";
    const offer = body?.offer;
    const area = typeof body?.area === "string" ? body.area.trim() : "";
    const timeframe = body?.timeframe;
    const sourcePath =
      typeof body?.sourcePath === "string" &&
      body.sourcePath.startsWith("/") &&
      !body.sourcePath.startsWith("//")
        ? body.sourcePath.slice(0, 500)
        : "/";
    const budgetInput = typeof body?.budget === "string" ? body.budget.trim() : "";
    const budget = budgetInput && budgetInput !== "No budget specified"
      ? Number(budgetInput)
      : null;

    if (
      !userName ||
      userName.length > 120 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail) ||
      userEmail.length > 254 ||
      !["Buy", "Rent"].includes(offer) ||
      !area ||
      area.length > 100 ||
      !["Immediately", "1-3 Months", "3+ Months", "Just exploring"].includes(timeframe) ||
      (budget !== null && (!Number.isFinite(budget) || budget <= 0 || budget > 1000000000)) ||
      (userPhone && !/^[+\d().\s-]{7,32}$/.test(userPhone))
    ) {
      return Response.json({ error: "Please check your request details and try again." }, { status: 400 });
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim();
    const resendApiKey = process.env.RESEND_API_KEY;
    if (!adminEmail || !resendApiKey) {
      console.error("Property match request email is not configured.");
      return Response.json(
        { error: "We cannot receive property requests right now. Please try again later." },
        { status: 503 }
      );
    }

    const userMessage = [
      `Request: ${offer} property`,
      `Preferred area: ${area}`,
      `Maximum budget: ${budget === null ? "Not specified" : `$${budget.toLocaleString("en-US")} USD`}`,
      `Timeline: ${timeframe}`,
      `WhatsApp: ${userPhone || "Not provided"}`,
      `Source page: ${sourcePath}`,
    ].join("\n");
    let leadId = null;
    try {
      const leadRef = await addDoc(collection(db, "leads"), {
        userName,
        userEmail,
        userPhone,
        userMessage,
        listingId: "",
        listingTitle: "Free property matching request",
        listingUrl: `https://www.zanzihome.com${sourcePath}`,
        companyName: "ZanziHome",
        companyEmail: adminEmail,
        companyEmailKey: adminEmail.toLowerCase(),
        leadType: "property_match",
        offer,
        area,
        budget,
        timeframe,
        sourcePath,
        status: "new",
        createdAt: serverTimestamp(),
      });
      leadId = leadRef.id;
    } catch (storageError) {
      console.error("Failed to save property match request:", storageError);
    }

    const budgetLabel = budget === null
      ? "No budget specified"
      : `$${budget.toLocaleString("en-US")} USD`;
    const requestRows = `
      <tr><td style="padding:10px 0;color:#64748b">Request</td><td style="padding:10px 0;text-align:right;font-weight:700">${escapeHtml(offer)} a property</td></tr>
      <tr><td style="padding:10px 0;color:#64748b">Preferred area</td><td style="padding:10px 0;text-align:right;font-weight:700">${escapeHtml(area)}</td></tr>
      <tr><td style="padding:10px 0;color:#64748b">Maximum budget</td><td style="padding:10px 0;text-align:right;font-weight:700">${escapeHtml(budgetLabel)}</td></tr>
      <tr><td style="padding:10px 0;color:#64748b">Timeline</td><td style="padding:10px 0;text-align:right;font-weight:700">${escapeHtml(timeframe)}</td></tr>
    `;
    const emailShell = (content) => `
      <div style="margin:0;padding:32px 12px;background:#f3f6f3;font-family:Arial,sans-serif;color:#17251b">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e3ebe5;border-radius:16px;overflow:hidden">
          <div style="padding:22px 28px;background:#013a17;color:#ffffff">
            <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase">ZanziHome</div>
            <div style="margin-top:5px;font-size:13px;color:#d1e2c9">Property in Zanzibar, made easier</div>
          </div>
          <div style="padding:28px">${content}</div>
          <div style="padding:18px 28px;border-top:1px solid #e5e7eb;color:#64748b;font-size:12px">
            ZanziHome · Zanzibar property marketplace
          </div>
        </div>
      </div>
    `;
    const adminHtml = emailShell(`
      <div style="margin-bottom:18px;padding:8px 12px;display:inline-block;border-radius:20px;background:#e8f5ec;color:#166534;font-size:12px;font-weight:700">NEW MATCH LEAD</div>
      <h1 style="margin:0 0 8px;font-size:23px;color:#013a17">New property match request</h1>
      <p style="margin:0 0 22px;color:#64748b;line-height:1.6">A visitor has requested help finding a property. Reply directly to this email to contact them.</p>
      <div style="margin-bottom:20px;padding:16px;border:1px solid #e5e7eb;border-radius:12px">
        <div style="margin-bottom:8px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Contact</div>
        <div style="margin:5px 0"><strong>Name:</strong> ${escapeHtml(userName)}</div>
        <div style="margin:5px 0"><strong>Email:</strong> <a href="mailto:${escapeHtml(userEmail)}" style="color:#013a17">${escapeHtml(userEmail)}</a></div>
        <div style="margin:5px 0"><strong>WhatsApp:</strong> ${escapeHtml(userPhone || "Not provided")}</div>
      </div>
      <div style="padding:16px;border:1px solid #e5e7eb;border-radius:12px">
        <div style="margin-bottom:8px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Property preferences</div>
        <table style="width:100%;border-collapse:collapse">${requestRows}</table>
      </div>
      <p style="margin:18px 0 0;color:#64748b;font-size:12px;line-height:1.6">
        Source: ${escapeHtml(sourcePath)}<br />
        Lead ID: ${escapeHtml(leadId || "Saved by email only")}
      </p>
    `);
    const customerHtml = emailShell(`
      <div style="margin-bottom:18px;padding:8px 12px;display:inline-block;border-radius:20px;background:#e8f5ec;color:#166534;font-size:12px;font-weight:700">REQUEST RECEIVED</div>
      <h1 style="margin:0 0 8px;font-size:23px;color:#013a17">Thanks, ${escapeHtml(userName)}!</h1>
      <p style="margin:0 0 22px;color:#475569;line-height:1.7">
        We have received your property request. Our team will review your preferences and get back to you using the contact details you provided.
      </p>
      <div style="padding:16px;border:1px solid #e5e7eb;border-radius:12px">
        <div style="margin-bottom:8px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Your request</div>
        <table style="width:100%;border-collapse:collapse">${requestRows}</table>
      </div>
      <p style="margin:20px 0 0;color:#64748b;font-size:13px;line-height:1.6">
        Need to add anything? Reply to this email and our team will see your message.
      </p>
    `);

    const resend = new Resend(resendApiKey);
    const emailResults = await Promise.allSettled([
      resend.emails.send({
        from: "ZanziHome <louie@zanzihome.com>",
        to: [adminEmail],
        replyTo: userEmail,
        subject: `New match lead: ${offer} in ${area}`,
        html: adminHtml,
      }),
      resend.emails.send({
        from: "ZanziHome <louie@zanzihome.com>",
        to: [userEmail],
        replyTo: adminEmail,
        subject: "We received your Zanzibar property request",
        html: customerHtml,
      }),
    ]);

    const emailErrors = emailResults.map((result) =>
      result.status === "rejected"
        ? result.reason?.message || "Email send failed"
        : result.value.error?.message || result.value.error || null
    );
    const adminEmailSent = !emailErrors[0];
    const customerEmailSent = !emailErrors[1];

    if (!adminEmailSent || !customerEmailSent) {
      console.error("Match lead email delivery failed:", {
        adminEmailSent,
        customerEmailSent,
        errors: emailErrors.filter(Boolean),
      });
      const error = !adminEmailSent && !customerEmailSent
        ? leadId
          ? "Your request was saved, but we could not send either confirmation email."
          : "We could not save your request or send either confirmation email."
        : !adminEmailSent
          ? leadId
            ? "Your request was saved, but our team notification could not be sent."
            : "We could not save your request or notify our team by email."
          : leadId
            ? "Your request was saved and sent to our team, but the confirmation email could not be sent."
            : "Your request reached our team by email, but could not be saved to the admin dashboard or confirmed by email.";
      return Response.json(
        { error, saved: Boolean(leadId), adminEmailSent, customerEmailSent },
        { status: 502 }
      );
    }

    return Response.json({
      ok: true,
      leadId,
      adminEmailSent,
      customerEmailSent,
      warning: leadId
        ? undefined
        : "Your request reached our team, but a temporary storage issue prevented it from appearing in the admin dashboard.",
    });
  } catch (error) {
    console.error("Property match request failed:", error);
    return Response.json(
      { error: "We could not submit your request. Please try again." },
      { status: 500 }
    );
  }
}
