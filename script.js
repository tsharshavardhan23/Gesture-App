const videoElement = document.querySelector('.input_video');
const canvasElement = document.querySelector('.output_canvas');
const canvasCtx = canvasElement.getContext('2d');

const gestureText = document.getElementById('gestureText');
const volumeText = document.getElementById('volumeText');

canvasElement.width = window.innerWidth;
canvasElement.height = window.innerHeight;

let particles = [];
let gameObjects = [];

// =========================
// PARTICLE CLASS
// =========================
class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 8 + 2;
        this.speedX = (Math.random() - 0.5) * 5;
        this.speedY = (Math.random() - 0.5) * 5;
        this.life = 100;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life--;
    }

    draw() {
        canvasCtx.beginPath();
        canvasCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        canvasCtx.fillStyle = 'orange';
        canvasCtx.fill();
    }
}

// =========================
// GAME OBJECTS
// =========================
function createGameObject() {
    gameObjects.push({
        x: Math.random() * canvasElement.width,
        y: -50,
        size: 40,
        speed: 2 + Math.random() * 3
    });
}

setInterval(createGameObject, 1000);

function drawGameObjects(handX, handY) {
    for (let i = 0; i < gameObjects.length; i++) {

        let obj = gameObjects[i];

        obj.y += obj.speed;

        canvasCtx.beginPath();
        canvasCtx.arc(obj.x, obj.y, obj.size, 0, Math.PI * 2);
        canvasCtx.fillStyle = 'red';
        canvasCtx.fill();

        let dx = handX - obj.x;
        let dy = handY - obj.y;
        let dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < obj.size + 30) {
            gameObjects.splice(i, 1);
            i--;
        }
    }
}

// =========================
// DRAW MAGIC CIRCLE
// =========================
function drawMagicCircle(x, y) {

    canvasCtx.beginPath();
    canvasCtx.arc(x, y, 80, 0, Math.PI * 2);
    canvasCtx.strokeStyle = 'orange';
    canvasCtx.lineWidth = 5;
    canvasCtx.stroke();

    canvasCtx.beginPath();
    canvasCtx.arc(x, y, 50, 0, Math.PI * 2);
    canvasCtx.strokeStyle = 'yellow';
    canvasCtx.lineWidth = 2;
    canvasCtx.stroke();
}

// =========================
// MAIN RESULTS
// =========================
function onResults(results) {

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    canvasCtx.drawImage(
        results.image,
        0,
        0,
        canvasElement.width,
        canvasElement.height
    );

    if (results.multiHandLandmarks) {

        for (const landmarks of results.multiHandLandmarks) {

            // Index fingertip
            const indexFinger = landmarks[8];
            const thumbFinger = landmarks[4];

            let x = indexFinger.x * canvasElement.width;
            let y = indexFinger.y * canvasElement.height;

            let thumbX = thumbFinger.x * canvasElement.width;
            let thumbY = thumbFinger.y * canvasElement.height;

            // Draw hand points
            for (const point of landmarks) {
                canvasCtx.beginPath();
                canvasCtx.arc(
                    point.x * canvasElement.width,
                    point.y * canvasElement.height,
                    6,
                    0,
                    Math.PI * 2
                );
                canvasCtx.fillStyle = 'lime';
                canvasCtx.fill();
            }

            // =========================
            // VIRTUAL MOUSE POINTER
            // =========================
            canvasCtx.beginPath();
            canvasCtx.arc(x, y, 20, 0, Math.PI * 2);
            canvasCtx.fillStyle = 'cyan';
            canvasCtx.fill();

            // =========================
            // VOLUME CONTROL
            // =========================
            let dx = x - thumbX;
            let dy = y - thumbY;

            let distance = Math.sqrt(dx * dx + dy * dy);

            let volume = Math.min(100, Math.floor(distance / 2));

            volumeText.innerText = `Volume: ${volume}%`;

            // Draw line between fingers
            canvasCtx.beginPath();
            canvasCtx.moveTo(x, y);
            canvasCtx.lineTo(thumbX, thumbY);
            canvasCtx.strokeStyle = 'white';
            canvasCtx.lineWidth = 4;
            canvasCtx.stroke();

            // =========================
            // GESTURE DETECTION
            // =========================
            if (distance < 50) {
                gestureText.innerText = 'Gesture: Pinch';
            } else {
                gestureText.innerText = 'Gesture: Open Hand';
            }

            // =========================
            // AR MAGIC EFFECTS
            // =========================
            drawMagicCircle(x, y);

            particles.push(new Particle(x, y));

            for (let i = 0; i < particles.length; i++) {
                particles[i].update();
                particles[i].draw();

                if (particles[i].life <= 0) {
                    particles.splice(i, 1);
                    i--;
                }
            }

            // =========================
            // GESTURE GAME
            // =========================
            drawGameObjects(x, y);

            // =========================
            // SIGN LANGUAGE DEMO
            // =========================
            if (landmarks[8].y < landmarks[6].y) {
                gestureText.innerText = 'Gesture: Pointing';
            }
        }
    }

    canvasCtx.restore();
}

// =========================
// MEDIAPIPE SETUP
// =========================
const hands = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({ image: videoElement });
    },
    width: 1280,
    height: 720
});

camera.start();