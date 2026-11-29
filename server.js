require("dotenv").config();
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.post("/api/sortear", async (req, res) => {
  try {
    const { participantes, presupuesto, fechaEvento, mensajeExtra } = req.body;
    if (!participantes || participantes.length < 2) {
      return res.status(400).json({ ok: false, error: "Faltan participantes." });
    }

  const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  requireTLS: true,
  connectionTimeout: 10000,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

    const receptores = [...participantes];
    for (let i = receptores.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [receptores[i], receptores[j]] = [receptores[j], receptores[i]];
    }

    for (let i = 0; i < participantes.length; i++) {
      const giver = participantes[i];
      const receiver = receptores[i];
      await transporter.sendMail({
        from: `"Cartero Amigo Secreto" <${process.env.EMAIL_USER}>`,
        to: giver.email,
        subject: "Tu Amigo Secreto de Navidad",
        html: `<p>Hola <strong>${giver.nombre}</strong>, te toco: <strong>${receiver.nombre}</strong>.</p><p>Presupuesto: ${presupuesto || "A definir"} | Fecha: ${fechaEvento || "Por confirmar"}</p><p>${mensajeExtra || ""}</p>`,
      });
    }

    res.json({ ok: true, enviados: participantes.length });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Servidor corriendo en puerto " + PORT);
});
