const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const keyboard = document.getElementById("keyboard");
const output = document.getElementById("output");

let lastPressed = "";
let smoothedX = 0;
let smoothedY = 0;
let lastClickTime = 0;
const CLICK_DELAY = 400; // ms

// ✅ KLAVIATURA
const keyboardLayout = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["Z", "X", "C", "V", "B", "N", "M"],
    ["SPACE", "DEL"]
];

// 🔥 KEY CACHE (MUHIM)
const keyElements = [];

// KLAVIATURA CREATE
keyboardLayout.forEach(row => {
    const rowDiv = document.createElement("div");
    rowDiv.className = "row";

    row.forEach(letter => {
        const key = document.createElement("div");
        key.className = "key";
        key.innerText = letter;
        key.dataset.key = letter;

        if (letter === "SPACE") key.classList.add("space");
        if (letter === "DEL") key.classList.add("del");

        rowDiv.appendChild(key);
        keyElements.push(key); // 🔥 CACHE
    });

    keyboard.appendChild(rowDiv);
});

// CANVAS
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// CAMERA
navigator.mediaDevices.getUserMedia({ video: true })
    .then(stream => {
        video.srcObject = stream;
    });

// MEDIAPIPE
const hands = new Hands({
    locateFile: file => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 0, // 🔥 LIGHT MODE
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
});

// RESULT
hands.onResults(results => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) return;

    const landmarks = results.multiHandLandmarks[0];

    // ✋ DRAW
    drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
        color: "lime",
        lineWidth: 2
    });

    drawLandmarks(ctx, landmarks, {
        color: "red",
        radius: 3
    });

    const index = landmarks[8];
    const thumb = landmarks[4];

    let x = index.x * canvas.width;
    let y = index.y * canvas.height;

    // 🔥 SMOOTHING (MUHIM)
    smoothedX = smoothedX * 0.7 + x * 0.3;
    smoothedY = smoothedY * 0.7 + y * 0.3;

    // CURSOR
    ctx.beginPath();
    ctx.arc(smoothedX, smoothedY, 10, 0, 2 * Math.PI);
    ctx.fillStyle = "yellow";
    ctx.fill();

    // CLICK
    const dx = thumb.x - index.x;
    const dy = thumb.y - index.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const isClick = distance < 0.05;

    // 🔥 CACHE LOOP (TEZ)
    for (let key of keyElements) {
        const rect = key.getBoundingClientRect();

        if (
            smoothedX > rect.left &&
            smoothedX < rect.right &&
            smoothedY > rect.top &&
            smoothedY < rect.bottom
        ) {
            key.classList.add("active");

            if (isClick && lastPressed !== key.dataset.key) {
                lastPressed = key.dataset.key;

                if (lastPressed === "SPACE") {
                    output.innerText += " ";
                }
                else if (lastPressed === "DEL") {
                    output.innerText = output.innerText.slice(0, -1);
                }
                else {
                    output.innerText += lastPressed;
                }
            }

        } else {
            key.classList.remove("active");
        }
    }

    // CLICK RESET
    if (!isClick) lastPressed = "";
});

// CAMERA LOOP
const camera = new Camera(video, {
    onFrame: async () => {
        await hands.send({ image: video });
    },
    width: 640,
    height: 480
});


const now = Date.now();

for (let key of keyElements) {
  const rect = key.getBoundingClientRect();

  if (
    smoothedX > rect.left &&
    smoothedX < rect.right &&
    smoothedY > rect.top &&
    smoothedY < rect.bottom
  ) {
    key.classList.add("active");

    if (isClick && now - lastClickTime > CLICK_DELAY) {
      lastClickTime = now;

      const pressedKey = key.dataset.key;

      if (pressedKey === "SPACE") {
        output.innerText += " ";
      } 
      else if (pressedKey === "DEL") {
        output.innerText = output.innerText.slice(0, -1);
      } 
      else {
        output.innerText += pressedKey;
      }
    }

  } else {
    key.classList.remove("active");
  }
}


camera.start();