const btnNo = document.getElementById('btn-no');
const btnYes = document.getElementById('btn-yes');
const uiLayer = document.getElementById('ui-layer');
const planet = document.getElementById('planet');
const finalMessage = document.getElementById('final-message');
const flash = document.getElementById('flash');
const canvas = document.getElementById('starfield');
const ctx = canvas.getContext('2d');

// --- 1. ESTADO GLOBAL CENTRALIZADO ---
const state = {
    warp: { active: false, currentSpeed: 0.5, targetSpeed: 0.5 },
    pointer: { x: -1000, y: -1000 }, // Inicia fuera de pantalla
    btn: { x: 0, y: 0, targetX: 0, targetY: 0, isCaught: false }
};

const funnyTexts = ["¡Uy, casi!", "Nop", "¿Segura?", "Intenta de nuevo", "Muy lenta", "Jaja, no", "¡Por aquí no!"];
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// --- 2. RASTREO DE PUNTERO (Eficiente) ---
// Solo actualizamos coordenadas, la física se calcula en el loop de renderizado
const updatePointer = (e) => {
    state.pointer.x = e.clientX ?? e.touches?.[0].clientX ?? -1000;
    state.pointer.y = e.clientY ?? e.touches?.[0].clientY ?? -1000;
};
window.addEventListener('pointermove', updatePointer, { passive: true });
window.addEventListener('touchstart', updatePointer, { passive: true });

// --- 3. LA TRAMPA: TELETRANSPORTE INTELIGENTE ---
btnNo.addEventListener('click', async (e) => {
    e.preventDefault();
    if (state.btn.isCaught) return; 
    state.btn.isCaught = true;

    // Desconectar el rastreo para que deje de huir
    window.removeEventListener('pointermove', updatePointer);
    window.removeEventListener('touchstart', updatePointer);

    // Matemáticas de colisión: Obtener posiciones exactas en el DOM
    const rectNo = btnNo.getBoundingClientRect();
    const rectYes = btnYes.getBoundingClientRect();

    // Calcular la diferencia de posición exacta entre ambos
    const deltaX = rectYes.left - rectNo.left;
    const deltaY = rectYes.top - rectNo.top;

    // Efecto de teletransporte elástico (curva bezier para que rebote un poco)
    btnNo.style.transition = 'transform 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55), background-color 0.3s';
    btnYes.style.transition = 'transform 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55), opacity 0.3s';

    // Teletransportar físicamente (El NO va al SI, y el SI va al NO)
    state.btn.x += deltaX;
    state.btn.y += deltaY;
    
    btnNo.style.transform = `translate(${state.btn.x}px, ${state.btn.y}px) scale(1.1)`;
    btnYes.style.transform = `translate(${-deltaX}px, ${-deltaY}px) scale(0.9)`;
    btnYes.style.opacity = '0.4'; 

    // Cambio de identidad
    setTimeout(() => {
        btnNo.innerText = "¡Te atrapé! (Sí)";
        btnNo.className = 'btn-primary';
        btnNo.style.transform = `translate(${state.btn.x}px, ${state.btn.y}px) scale(1)`; // Quitar el zoom del rebote
    }, 250);

    await sleep(1500);
    startWarpSequence();
});

btnYes.addEventListener('click', () => {
    if (!state.btn.isCaught) startWarpSequence();
});

// --- 4. SECUENCIA CINEMÁTICA ---
const startWarpSequence = async () => {
    uiLayer.classList.add('hidden');
    
    state.warp.active = true;
    state.warp.targetSpeed = 70; 
    
    await sleep(2200);
    flash.classList.add('active');
    
    await sleep(600);
    state.warp.active = false;
    state.warp.targetSpeed = 0.2; // Velocidad orbital muy lenta
    
    flash.classList.remove('active');
    planet.classList.add('arrive');
    
    await sleep(3000);
    finalMessage.classList.remove('hidden');
};

// --- 5. MOTOR GRÁFICO (Universo 3D + Física de Botón) ---
let stars = [];

const initCanvas = () => {
    // Escalar para pantallas Retina (celulares modernos)
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.scale(dpr, dpr);

    // Reiniciar estrellas
    stars = Array.from({ length: window.innerWidth > 600 ? 500 : 300 }, () => ({
        x: (Math.random() - 0.5) * window.innerWidth * 2,
        y: (Math.random() - 0.5) * window.innerHeight * 2,
        z: Math.random() * window.innerWidth,
        size: Math.random() * 1.5 + 0.5,
        color: `hsl(${Math.random() * 40 + 200}, 90%, ${Math.random() * 20 + 80}%)`
    }));
};

window.addEventListener('resize', initCanvas); 
initCanvas();

const renderLoop = () => {
    // --- LÓGICA DEL BOTÓN (Inercia Matemática) ---
    if (!state.btn.isCaught) {
        const rect = btnNo.getBoundingClientRect();
        // Usar las coordenadas base de cuando no hay transformación
        const centerX = rect.left - state.btn.x + rect.width / 2; 
        const centerY = rect.top - state.btn.y + rect.height / 2;

        const distX = centerX - state.pointer.x;
        const distY = centerY - state.pointer.y;
        const distance = Math.sqrt(distX * distX + distY * distY);

        const safeRadius = 150;

        if (distance < safeRadius) {
            const angle = Math.atan2(distY, distX);
            const force = (safeRadius - distance) * 0.9; // Potencia de repulsión

            state.btn.targetX += Math.cos(angle) * force;
            state.btn.targetY += Math.sin(angle) * force;

            // Límites elásticos
            const maxW = window.innerWidth * 0.4;
            const maxH = window.innerHeight * 0.4;
            state.btn.targetX = Math.max(-maxW, Math.min(maxW, state.btn.targetX));
            state.btn.targetY = Math.max(-maxH, Math.min(maxH, state.btn.targetY));

            if (Math.random() > 0.92) {
                btnNo.innerText = funnyTexts[Math.floor(Math.random() * funnyTexts.length)];
            }
        }

        // Lerp (Interpolación Lineal) para suavidad extrema
        state.btn.x += (state.btn.targetX - state.btn.x) * 0.15;
        state.btn.y += (state.btn.targetY - state.btn.y) * 0.15;
        
        // Quitar la transición CSS manual mientras huye, porque JS ya lo hace fluido
        btnNo.style.transition = 'none'; 
        btnNo.style.transform = `translate(${state.btn.x}px, ${state.btn.y}px)`;
    }

    // --- LÓGICA DEL ESPACIO ---
    state.warp.currentSpeed += (state.warp.targetSpeed - state.warp.currentSpeed) * 0.05;

    ctx.fillStyle = state.warp.currentSpeed > 5 ? 'rgba(1, 1, 3, 0.25)' : 'rgba(1, 1, 3, 1)';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;

    stars.forEach(star => {
        star.z -= state.warp.currentSpeed;

        if (star.z <= 0) {
            star.z = window.innerWidth;
            star.x = (Math.random() - 0.5) * window.innerWidth * 2;
            star.y = (Math.random() - 0.5) * window.innerHeight * 2;
        }

        const x = cx + star.x * (window.innerWidth / star.z);
        const y = cy + star.y * (window.innerWidth / star.z);
        const s = Math.max(0.1, star.size * (window.innerWidth / star.z) * 0.8);

        ctx.fillStyle = state.warp.currentSpeed > 10 ? '#00f2fe' : star.color;
        ctx.beginPath();
        
        if (state.warp.currentSpeed > 10) {
            const angle = Math.atan2(y - cy, x - cx);
            const stretch = s * (state.warp.currentSpeed * 0.3);
            ctx.ellipse(x, y, s, stretch, angle + Math.PI / 2, 0, Math.PI * 2);
        } else {
            ctx.arc(x, y, s, 0, Math.PI * 2);
        }
        ctx.fill();
    });
    
    // Llamada recursiva al motor
    requestAnimationFrame(renderLoop);
};

// Arrancar motor
renderLoop();