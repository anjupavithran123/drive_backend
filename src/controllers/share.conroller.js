import crypto from "crypto";
import nodemailer from "nodemailer";
import { supabase } from "../config/supabase.js";

export const shareResource = async (req, res) => {
  try {
    const { resourceId, resourceType, email, permission } = req.body;
    const ownerId = req.user?.id;

    // Validate request
    if (!resourceId || !resourceType || !email || !ownerId || !permission) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Generate secure token
    const token = crypto.randomBytes(32).toString("hex");

    // Insert share into Supabase
    const { data, error } = await supabase
      .from("shares")
      .insert({
        resource_id: resourceId,
        resource_type: resourceType,
        shared_with_email: email,
        permission,
        owner_id: ownerId,
        token
      })
      .select();

    if (error) {
      console.error("Supabase insert error:", error);
      return res.status(500).json({ message: error.message });
    }

    const share = data[0];

    // Prepare email
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    const link = `${process.env.FRONTEND_URL}/shared/${token}`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: `A ${resourceType} was shared with you`,
      html: `
        <p>${req.user.email} shared a <b>${resourceType}</b> with you.</p>
        <p>Permission: <b>${permission}</b></p>
        <p>Click here to access: <a href="${link}">${link}</a></p>
      `
    };

    // Send email
    await transporter.sendMail(mailOptions);

    res.json({ message: "Shared successfully, email sent!", share });

  } catch (err) {
    console.error("Error sharing resource:", err);
    res.status(500).json({ message: err.message });
  }
};

// Optional: get shared resource by token
export const getSharedResource = async (req, res) => {
  try {
    const { token } = req.params;

    const { data, error } = await supabase
      .from("shares")
      .select("*")
      .eq("token", token)
      .single();

    if (error || !data) return res.status(404).json({ message: "Share not found" });

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};
