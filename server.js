require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

function sortearSinAutoasignacion(lista) {
  const n = lista.length;
  if (n < 2) return [...lista];

  for (let intento = 0; intento < 50; intento++) {
    const receptores = [...lista];
    for (let i = receptores.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [receptores[i], receptores[j]] = [receptores[j], receptores[i]];
    }

    const tieneAuto = lista.some(
      (persona, idx) =>
        persona.email.trim().toLowerCase() ===
        receptores[idx].email.trim().toLowerCase()
    );

    if (!tieneAuto) {
      return receptores;
    }
  }

  return lista.map((_, idx) => lista[(idx + 1) % n]);
}

app.post("/api/sortear", async (req, res) => {
  try {
    const { participantes, presupuesto, fechaEvento, mensajeExtra } = req.body;

    if (!Array.isArray(participantes) || participantes.length < 2) {
      return res
        .status(400)
        .json({ ok: false, error: "Agrega al menos 2 participantes." });
    }

    if (!process.env.BREVO_API_KEY || !process.env.SENDER_EMAIL) {
      return res.status(500).json({
        ok: false,
        error: "Falta configurar BREVO_API_KEY o SENDER_EMAIL en Railway.",
      });
    }

    const receptores = sortearSinAutoasignacion(participantes);

    for (let i = 0; i < participantes.length; i++) {
      const giver = participantes[i];
      const receiver = receptores[i];

      const cuerpoTexto =
        `Hola ${giver.nombre}, te tocó regalarle a: ${receiver.nombre}.\n` +
        (presupuesto ? `Presupuesto: ${presupuesto}\n` : "") +
        (fechaEvento ? `Fecha: ${fechaEvento}\n` : "") +
        (mensajeExtra ? `Mensaje: ${mensajeExtra}\n` : "");

      const respuesta = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": process.env.BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender: {
            name: "Amigo Secreto",
            email: process.env.SENDER_EMAIL.trim(),
          },
          to: [
            {
              email: giver.email.trim(),
              name: giver.nombre.trim(),
            },
          ],
          subject: `Tu Amigo Secreto${presupuesto ? ` (${presupuesto})` : ""}`,
          textContent: cuerpoTexto,
        }),
      });

      if (!respuesta.ok) {
        const detalle = await respuesta.text();
        throw new Error(`Error Brevo: ${detalle}`);
      }
    }

    return res.json({ ok: true, enviados: participantes.length });
  } catch (err) {
    console.error("Error en /api/sortear:", err);
    return res
      .status(500)
      .json({ ok: false, error: err.message || "Error al enviar correos." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
