// Variables globales
let model, webcam, labelContainer, maxPredictions;
let port, writer;
let lastPredictionTime = 0;
let predictionInterval = 3000; // Enviar cada 2 segundos
// ======================
// 🔹 Conectar Micro:bit
// ======================
async function conectarMicrobit() {
    try {
        port = await navigator.serial.requestPort();
        await port.open({ baudRate: 115200 });
        writer = port.writable.getWriter();
        console.log("✅ Micro:bit conectada");
    } catch (err) {
        console.error("❌ Error al conectar:", err);
    }
}

function enviarOrden(orden) {
    if (writer) {
        writer.write(new TextEncoder().encode(`${orden}\n`));
        console.log("Enviado a Micro:bit:", orden);
    } else {
        console.warn("⚠️ No hay conexión con la Micro:bit todavía.");
    }
}



// ===================================
// 🔹 Inicializar cámara y el modelo
// ===================================
async function init() {
    const modelURL = "./model.json";
    const metadataURL = "./metadata.json";

    // Cargar el modelo entrenado
    model = await tmImage.load(modelURL, metadataURL);
    maxPredictions = model.getTotalClasses();

    // Configurar la cámara
    const flip = true;
    webcam = new tmImage.Webcam(200, 200, flip);
    await webcam.setup();
    await webcam.play();
    window.requestAnimationFrame(loop);

    // Mostrar cámara en la página
    document.getElementById("webcam-container").appendChild(webcam.canvas);

    // Mostrar etiquetas
    labelContainer = document.getElementById("label-container");
    for (let i = 0; i < maxPredictions; i++) {
        labelContainer.appendChild(document.createElement("div"));
    }

    console.log("✅ Cámara y modelo listos");
}

// ============================
// 🔹 Bucle de predicciones
// ============================
async function loop() {
    webcam.update();
    window.requestAnimationFrame(loop);

    let now = Date.now();
    if (now - lastPredictionTime > predictionInterval) {
        await predict();  // solo predice cada 3s
        lastPredictionTime = now;
    }
}

// ============================
// 🔹 Clasificar imagen actual
// ============================
async function predict() {
    const prediction = await model.predict(webcam.canvas);

    // Mostrar etiquetas en pantalla
    for (let i = 0; i < maxPredictions; i++) {
        const classPrediction =
            prediction[i].className + ": " + prediction[i].probability.toFixed(2);
        labelContainer.childNodes[i].innerHTML = classPrediction;
    }

    // Elegir la clase con mayor probabilidad
    let mejor = prediction.reduce((a, b) =>
        a.probability > b.probability ? a : b
    );

    console.log("Clase detectada:", mejor.className, "Prob:", mejor.probability.toFixed(2));

    // Enviar a la Micro:bit según clase detectada
    if (mejor.className === "Orgánico") {
        enviarOrden("ORG");
    } else if (mejor.className === "Papel") {
        enviarOrden("PAP");
    } else if (mejor.className === "Plástico") {
        enviarOrden("PLA");
    }

}
