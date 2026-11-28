// Alfabeto de 27 caracteres (incluye Ñ). Se trabaja en módulo 27.
const ALFABETO = ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","Ñ","O","P","Q","R","S","T","U","V","W","X","Y","Z"];
const N = ALFABETO.length;
const RELLENO = ALFABETO.indexOf("X");

const mod27 = (n) => ((n % N) + N) % N;

// Inverso multiplicativo de a en Z27 (null si no existe)
function getInversoModular(a) {
    a = mod27(a);
    for (let x = 1; x < N; x++) {
        if ((a * x) % N === 1) return x;
    }
    return null;
}

/**
 * Limpia el texto: unifica Unicode, pasa a mayúsculas, quita tildes
 * (conservando la Ñ) y descarta lo que no sea del alfabeto.
 * Devuelve el texto limpio y cuántos caracteres se ignoraron.
 */
function limpiarTexto(texto) {
    let limpio = "";
    let ignorados = 0;
    for (const original of texto.normalize("NFC").toUpperCase()) {
        let c = original;
        if (c !== "Ñ") {
            // Á -> A, Ü -> U, etc. (sin tocar la Ñ)
            c = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        }
        if (ALFABETO.includes(c)) {
            limpio += c;
        } else if (!/\s/.test(original)) {
            ignorados++; // los espacios no se cuentan como aviso
        }
    }
    return { limpio, ignorados };
}

function mcd(a, b) {
    while (b) [a, b] = [b, a % b];
    return a;
}

const fmtMat = (x) => `[[${x[0][0]}, ${x[0][1]}], [${x[1][0]}, ${x[1][1]}]]`;

const textoANumeros = (texto) => Array.from(texto, (c) => ALFABETO.indexOf(c));
const numerosATexto = (nums) => nums.map((n) => ALFABETO[n]).join("");

// Lee un campo de la matriz; devuelve null si no es un entero válido
function leerEntero(id) {
    const valor = document.getElementById(id).value.trim();
    if (!/^-?\d+$/.test(valor)) return null;
    const n = Number(valor);
    return Number.isSafeInteger(n) ? mod27(n) : null;
}

function mostrarError(msg) {
    document.getElementById("resultado").hidden = true;
    const e = document.getElementById("error");
    e.textContent = msg;
    e.hidden = false;
}

function limpiarError() {
    document.getElementById("error").hidden = true;
}

function procesar(cifrar) {
    limpiarError();

    // 1. Matriz (se reduce mod 27 al leerla; evita desbordes y negativos)
    const ids = ["k00", "k01", "k10", "k11"];
    const v = ids.map(leerEntero);
    if (v.includes(null)) {
        mostrarError("La matriz solo admite números enteros. Revisa que ningún campo esté vacío.");
        return;
    }
    const k = [[v[0], v[1]], [v[2], v[3]]];

    const det = mod27(k[0][0] * k[1][1] - k[0][1] * k[1][0]);
    const invDet = getInversoModular(det);
    if (invDet === null) {
        mostrarError(`Matriz inválida: el determinante (${det}) no tiene inverso en módulo 27. Prueba con otros números (el determinante no puede ser múltiplo de 3).`);
        return;
    }

    // 2. Mensaje
    const { limpio, ignorados } = limpiarTexto(document.getElementById("mensaje").value);
    if (limpio.length === 0) {
        mostrarError("Escribe un mensaje que contenga letras.");
        return;
    }
    if (!cifrar && limpio.length % 2 !== 0) {
        mostrarError("Un texto cifrado siempre tiene un número par de letras. Revisa que lo hayas copiado completo.");
        return;
    }

    // 3. Relleno (solo al cifrar)
    const p = textoANumeros(limpio);
    let rellenado = false;
    if (cifrar && p.length % 2 !== 0) {
        p.push(RELLENO);
        rellenado = true;
    }

    // 4. Matriz a aplicar (la inversa modular para descifrar)
    const m = cifrar
        ? k
        : [
            [mod27(k[1][1] * invDet), mod27(-k[0][1] * invDet)],
            [mod27(-k[1][0] * invDet), mod27(k[0][0] * invDet)]
        ];

    // 5. Multiplicación por bloques de 2, registrando cada paso
    const pasos = [];
    const detReal = k[0][0] * k[1][1] - k[0][1] * k[1][0];
    pasos.push("PASO 1. Matriz clave (reducida mod 27)");
    pasos.push(`  K = ${fmtMat(k)}`);
    pasos.push("PASO 2. Determinante");
    pasos.push(`  det = ${k[0][0]}·${k[1][1]} − ${k[0][1]}·${k[1][0]} = ${detReal} ≡ ${det} (mod 27)`);
    pasos.push("PASO 3. Validar invertibilidad");
    pasos.push(`  mcd(${det}, 27) = ${mcd(det, N)} → el determinante es coprimo con 27, la clave es válida`);

    let n = 4;
    if (!cifrar) {
        const adj = [[k[1][1], mod27(-k[0][1])], [mod27(-k[1][0]), k[0][0]]];
        pasos.push(`PASO ${n++}. Inverso del determinante`);
        pasos.push(`  ${det} · ${invDet} = ${det * invDet} ≡ 1 (mod 27), por lo tanto det⁻¹ = ${invDet}`);
        pasos.push(`PASO ${n++}. Matriz inversa = det⁻¹ · adjunta (mod 27)`);
        pasos.push(`  adjunta = ${fmtMat(adj)}`);
        pasos.push(`  K⁻¹ = ${invDet} · adjunta = ${fmtMat(m)}`);
    }

    pasos.push(`PASO ${n++}. Texto a números (A=0 ... Z=26)`);
    pasos.push(`  ${limpio}${rellenado ? "X" : ""} → ${p.join(", ")}${rellenado ? "  (X añadida como relleno)" : ""}`);

    pasos.push(`PASO ${n++}. Multiplicar por bloques de 2: ${cifrar ? "C" : "P"} = ${cifrar ? "K" : "K⁻¹"} · ${cifrar ? "P" : "C"} (mod 27)`);
    const out = [];
    for (let i = 0; i < p.length; i += 2) {
        const a = p[i], b = p[i + 1];
        const s1 = m[0][0] * a + m[0][1] * b;
        const s2 = m[1][0] * a + m[1][1] * b;
        const r1 = mod27(s1), r2 = mod27(s2);
        out.push(r1, r2);
        pasos.push(`  Bloque ${i / 2 + 1}: ${ALFABETO[a]}${ALFABETO[b]} = [${a}, ${b}]`);
        pasos.push(`    fila 1: ${m[0][0]}·${a} + ${m[0][1]}·${b} = ${s1} ≡ ${r1} → ${ALFABETO[r1]}`);
        pasos.push(`    fila 2: ${m[1][0]}·${a} + ${m[1][1]}·${b} = ${s2} ≡ ${r2} → ${ALFABETO[r2]}`);
    }

    // 6. Mostrar
    const notas = [];
    if (!cifrar) notas.push(`Matriz inversa usada: ${fmtMat(m)}.`);
    if (rellenado) notas.push("El mensaje tenía longitud impar: se añadió una X al final.");
    if (!cifrar) notas.push("Si el texto termina en X, puede ser un relleno añadido al cifrar.");
    if (ignorados > 0) notas.push(`Se ignoraron ${ignorados} carácter(es) que no son letras del alfabeto (números, signos...).`);

    document.getElementById("resTitulo").textContent = `Resultado ${cifrar ? "cifrado" : "descifrado"}:`;
    document.getElementById("resTexto").textContent = numerosATexto(out);
    document.getElementById("resInfo").textContent = notas.join(" ");
    document.getElementById("pasos").textContent = pasos.join("\n");
    document.getElementById("resultado").hidden = false;

    // La frase se compara ya normalizada por limpiarTexto: espacios fuera,
    // mayúsculas y Ñ preservada. Solo se activa en la acción de cifrar.
    const activarSorpresa = cifrar && limpio === "MALDITOJUAN";
    actualizarEasterEgg(activarSorpresa);

    // Los efectos especiales se disparan solo al cifrar y tras validar la operación.
    if (cifrar && !activarSorpresa) {
        if (limpio === "BLACKHOLE") activarEfectoEspecial("blackhole");
        else if (limpio === "MANUELF") activarEfectoEspecial("sentenciado");
    }

    if (typeof efectoResultado === "function") efectoResultado();
}

async function copiarResultado() {
    const texto = document.getElementById("resTexto").textContent;
    const btn = document.getElementById("btnCopiar");
    try {
        await navigator.clipboard.writeText(texto);
        btn.textContent = "¡Copiado!";
    } catch {
        btn.textContent = "No se pudo copiar";
    }
    setTimeout(() => (btn.textContent = "Copiar resultado"), 1500);
}

document.getElementById("btnCifrar").addEventListener("click", () => procesar(true));
document.getElementById("btnDescifrar").addEventListener("click", () => procesar(false));
document.getElementById("btnCopiar").addEventListener("click", copiarResultado);
document.getElementById("mensaje").addEventListener("keydown", (e) => {
    if (e.key === "Enter") procesar(true);
});

// ---------- Cables entre nodos (solo en pantallas anchas) ----------
(function () {
    const g = document.getElementById("grafo");
    const svg = document.getElementById("cables");
    if (!g || !svg || !window.ResizeObserver) return;
    const pares = [["po-clave", "pi-hill-a"], ["po-msg", "pi-hill-b"], ["po-hill", "pi-res"]];
    const centro = (id) => {
        const r = document.getElementById(id).getBoundingClientRect();
        const b = g.getBoundingClientRect();
        return [r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top];
    };
    function dibujar() {
        const b = g.getBoundingClientRect();
        svg.setAttribute("viewBox", `0 0 ${b.width} ${b.height}`);
        svg.innerHTML = pares.map(([a, c]) => {
            const [x1, y1] = centro(a), [x2, y2] = centro(c);
            const d = Math.max(30, Math.abs(x2 - x1) * 0.5);
            const t = `M${x1} ${y1} C${x1 + d} ${y1} ${x2 - d} ${y2} ${x2} ${y2}`;
            return `<path class="base" d="${t}"/><path class="pulso" d="${t}"/>`;
        }).join("");
    }
    const ro = new ResizeObserver(dibujar);
    ro.observe(g);
    document.querySelectorAll(".node").forEach((n) => ro.observe(n));
    dibujar();
})();

// ---------- Orbe holográfico interactivo: movimiento, pulsos y rotación ----------
function iniciarOrbe(canvas, btn, estado) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0, paused = reduced;
    let rotX = -0.22, rotY = 0.15, targetX = rotX, targetY = rotY;
    let dragging = false, lastX = 0, lastY = 0, pulse = 0, tick = 0;
    const particles = Array.from({length: 90}, (_,i) => ({
        a: i * 2.39996, r: .25 + (i % 13) / 19, z: Math.sin(i * 1.71)
    }));

    function resize() {
        const box = canvas.getBoundingClientRect();
        w = Math.max(1, box.width); h = Math.max(1, box.height);
        dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
        ctx.setTransform(dpr,0,0,dpr,0,0);
        draw();
    }
    function glow(x,y,r,color,alpha=1) {
        const g = ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,`rgba(${color},${.25*alpha})`);
        g.addColorStop(.45,`rgba(${color},${.09*alpha})`);
        g.addColorStop(1,`rgba(${color},0)`);
        ctx.fillStyle=g; ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    function draw() {
        if (!w || !h) return;
        ctx.clearRect(0,0,w,h);
        const cx=w/2, cy=h/2, R=Math.min(w,h)*.335;
        const breathe=1+Math.sin(tick*.018)*.018+pulse*.105;
        const rx=R*breathe, ry=R*.88*breathe;
        glow(cx,cy,rx*2.8,"62,35,255",1+pulse);
        glow(cx-rx*.24,cy-ry*.25,rx*1.7,"0,180,255",.8+pulse*.6);
        glow(cx+rx*.3,cy+ry*.2,rx*1.25,"194,48,255",.7+pulse);

        ctx.save();
        ctx.translate(cx,cy);
        ctx.rotate(rotY*.16);

        // Silueta esférica con volumen y borde refractado
        const sphere=ctx.createRadialGradient(-rx*.34,-ry*.4,rx*.025,rx*.08,ry*.12,rx*1.12);
        sphere.addColorStop(0,"rgba(231,249,255,.98)");
        sphere.addColorStop(.13,"rgba(150,211,255,.92)");
        sphere.addColorStop(.31,"rgba(105,115,255,.86)");
        sphere.addColorStop(.56,"rgba(113,54,244,.82)");
        sphere.addColorStop(.78,"rgba(31,20,120,.88)");
        sphere.addColorStop(1,"rgba(3,7,28,.96)");
        ctx.beginPath(); ctx.ellipse(0,0,rx*.82,ry*.82,0,0,Math.PI*2);
        ctx.fillStyle=sphere; ctx.shadowColor="#5f54ff"; ctx.shadowBlur=42+pulse*32; ctx.fill();
        ctx.shadowBlur=0;

        // Corrientes de luz internas, recortadas dentro de la esfera
        ctx.save();
        ctx.beginPath(); ctx.ellipse(0,0,rx*.81,ry*.81,0,0,Math.PI*2); ctx.clip();
        for(let k=0;k<7;k++){
            const y=-ry*.68+k*ry*.22+Math.sin(tick*.012+k)*ry*.035;
            ctx.beginPath();
            ctx.moveTo(-rx,y);
            ctx.bezierCurveTo(-rx*.45,y-ry*.42,rx*.12,y+ry*.5,rx,y-ry*.12);
            const hue=k%3===0?"105,239,255":(k%3===1?"185,113,255":"255,128,238");
            ctx.strokeStyle=`rgba(${hue},${.10+pulse*.14})`;
            ctx.lineWidth=7+(k%3)*3; ctx.shadowColor=`rgb(${hue})`; ctx.shadowBlur=22;
            ctx.stroke();
        }
        // Reflejo sedoso vertical
        const sheen=ctx.createLinearGradient(-rx*.5,-ry,rx*.65,ry);
        sheen.addColorStop(0,"rgba(255,255,255,.42)");
        sheen.addColorStop(.28,"rgba(161,222,255,.12)");
        sheen.addColorStop(.62,"rgba(255,255,255,0)");
        sheen.addColorStop(1,"rgba(196,118,255,.18)");
        ctx.fillStyle=sheen; ctx.fillRect(-rx,-ry,rx*2,ry*2);
        ctx.restore();

        // Anillos orbitales: planos inclinados, con halo y trazo fino
        for(let j=0;j<6;j++){
            ctx.save();
            const angle=rotY*.72+j*Math.PI/6+Math.sin(tick*.009+j)*.055;
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.ellipse(0,0,rx*(.96+j*.035),ry*(.58+j*.065),0,-.08,Math.PI*1.82);
            const col=j%2===0?"104,221,255":"169,113,255";
            ctx.strokeStyle=`rgba(${col},${.45+pulse*.35})`;
            ctx.lineWidth=j===2?3.1:1.25;
            ctx.shadowBlur=18+pulse*26; ctx.shadowColor=`rgb(${col})`; ctx.stroke();
            ctx.restore();
        }
        // Arcos blancos tipo cristal alrededor del núcleo
        for(let j=0;j<4;j++){
            ctx.save();
            ctx.rotate(rotX*.7+j*1.57+tick*.0015*(j%2?1:-1));
            ctx.beginPath();
            ctx.ellipse(0,0,rx*(1.08+j*.025),ry*(.91+j*.035),0,.18,Math.PI*1.66);
            ctx.strokeStyle=`rgba(224,245,255,${.48+pulse*.3})`;
            ctx.lineWidth=j===1?2.6:1.1;
            ctx.shadowColor="#a9caff"; ctx.shadowBlur=16+pulse*28; ctx.stroke();
            ctx.restore();
        }
        // Destellos puntuales en la superficie
        for(let i=0;i<particles.length;i++){
            const p=particles[i], a=p.a+tick*.003+rotY;
            const x=Math.cos(a)*rx*p.r*.78;
            const y=Math.sin(a*1.07+rotX)*ry*p.r*.78;
            const depth=(Math.sin(a+rotX)+1)/2;
            ctx.globalAlpha=.12+depth*.72;
            ctx.fillStyle=depth>.55?"#e8fcff":"#c5aaff";
            ctx.beginPath(); ctx.arc(x,y,.65+depth*1.35,0,Math.PI*2); ctx.fill();
        }
        ctx.restore();
        ctx.globalAlpha=1;

        // Halo exterior y pequeños destellos laterales
        ctx.beginPath(); ctx.ellipse(cx,cy,rx*1.28,ry*1.2,Math.sin(tick*.008)*.05,0,Math.PI*2);
        ctx.strokeStyle=`rgba(114,146,255,${.16+pulse*.14})`; ctx.lineWidth=1.2; ctx.stroke();
        for(let n=0;n<4;n++){
            const a=tick*.012+n*Math.PI/2;
            const x=cx+Math.cos(a)*rx*1.23, y=cy+Math.sin(a)*ry*1.14;
            ctx.beginPath();ctx.arc(x,y,1.2+pulse*1.6,0,Math.PI*2);
            ctx.fillStyle="rgba(205,239,255,.85)";ctx.shadowColor="#83bfff";ctx.shadowBlur=12;ctx.fill();ctx.shadowBlur=0;
        }
    }
    function frame() {
        if (paused) return;
        tick++;
        rotX += (targetX-rotX)*.075;
        rotY += (targetY-rotY)*.075;
        pulse *= .91;
        if (!dragging) targetY += .0018;
        draw();
        raf=requestAnimationFrame(frame);
    }
    function setPaused(value) {
        paused=value;
        if(btn){
            btn.setAttribute("aria-pressed",String(value));
            const label=btn.querySelector(".txt");
            if(label) label.textContent=value?"Reanudar":"Poner en espera";
        }
        if(estado) estado.textContent=value?"En espera":"En movimiento";
        if(value){cancelAnimationFrame(raf);raf=0;draw();}
        else if(!raf) raf=requestAnimationFrame(frame);
    }
    canvas.addEventListener("pointerdown",e=>{
        dragging=true; lastX=e.clientX; lastY=e.clientY;
        canvas.classList.add("is-dragging"); canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove",e=>{
        if(!dragging)return;
        const dx=e.clientX-lastX,dy=e.clientY-lastY; lastX=e.clientX;lastY=e.clientY;
        targetY+=dx*.009; targetX=Math.max(-1.15,Math.min(1.15,targetX+dy*.008));
        pulse=Math.min(1,pulse+.08);
        if(paused)draw();
    });
    const stop=()=>{dragging=false;canvas.classList.remove("is-dragging");};
    canvas.addEventListener("pointerup",stop); canvas.addEventListener("pointercancel",stop);
    if(btn) btn.addEventListener("click",()=>setPaused(!paused));
    new ResizeObserver(resize).observe(canvas);
    resize();
    setPaused(paused);
    return {pulse:()=>{pulse=1;if(paused)draw();}};
}
const orbMain=iniciarOrbe(document.getElementById("esfera"),document.getElementById("btnEspera"),document.getElementById("esferaEstado"));
const orbIntro=iniciarOrbe(document.getElementById("esferaGrande"),document.getElementById("btnEsperaIntro"),document.getElementById("esferaEstadoIntro"));

// Cada pulsación en el campo de mensaje activa un pulso de energía en ambos orbes.
document.getElementById("mensaje").addEventListener("input",()=>{
    if(orbMain)orbMain.pulse();
    if(orbIntro)orbIntro.pulse();
});

// El easter egg se activa solo al CIFRAR la frase, no al descifrarla.
function actualizarEasterEgg(activar) {
    const pares = [
        [document.getElementById("esfera"), document.getElementById("easterEgg"), document.getElementById("visualWrap")],
        [document.getElementById("esferaGrande"), document.getElementById("easterEggIntro"), document.getElementById("introVisualWrap")]
    ];
    pares.forEach(([orb, sorpresa, wrap]) => {
        if (!orb || !sorpresa || !wrap) return;
        orb.hidden = activar;
        sorpresa.hidden = !activar;
        wrap.classList.toggle("is-easter", activar);
    });
    const panel = document.querySelector(".node-esfera");
    if (panel) panel.classList.toggle("is-easter", activar);
}

// ---------- Easter eggs cinematográficos: BLACKHOLE y MANUELF ----------
let efectoEspecialActivo = null;
let efectoEspecialTimer = 0;
let quitarEscapeEspecial = null;

function cerrarEfectoEspecial() {
    if (!efectoEspecialActivo) return;
    clearTimeout(efectoEspecialTimer);
    document.getElementById("efectoEspecial")?.remove();
    document.body.classList.remove("modo-blackhole", "modo-sentenciado");
    if (quitarEscapeEspecial) quitarEscapeEspecial();
    quitarEscapeEspecial = null;
    efectoEspecialActivo = null;
}

function activarEfectoEspecial(tipo) {
    cerrarEfectoEspecial();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const overlay = document.createElement("div");
    overlay.id = "efectoEspecial";
    overlay.className = `efecto-especial ${tipo === "blackhole" ? "efecto-blackhole" : "efecto-sentenciado"}`;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", tipo === "blackhole" ? "Easter egg: agujero negro" : "Easter egg: sentenciado");
    overlay.innerHTML = tipo === "blackhole" ? `
      <div class="bh-stars" aria-hidden="true"></div><div class="bh-scene" aria-hidden="true">
        <div class="bh-lens"></div><div class="bh-disk"></div><div class="bh-core"></div>
        <div class="bh-ring bh-ring-a"></div><div class="bh-ring bh-ring-b"></div><div class="bh-particle-field"></div></div>
      <div class="bh-caption"><span>EVENTO HORIZONTE</span><strong>BLACK HOLE</strong><small>ESC · volver a la realidad</small></div>
      <button class="egg-close" type="button" aria-label="Cerrar efecto">ESC <span>×</span></button>` : `
      <div class="sentenciado-stars" aria-hidden="true"></div><div class="sentenciado-scene" aria-hidden="true">
        <div class="bowstring"></div><div class="bow"></div><div class="arrow-shaft"><i class="arrow-head"></i><i class="arrow-feather"></i></div>
        <div class="impact-flash"></div><div class="impact-mark"></div></div>
      <div class="sentenciado-title"><span>VEREDICTO</span><strong>SENTENCIADO</strong><small>ESC · volver a la realidad</small></div>
      <button class="egg-close" type="button" aria-label="Cerrar efecto">ESC <span>×</span></button>`;
    document.body.appendChild(overlay);
    efectoEspecialActivo = tipo;
    document.body.classList.add(tipo === "blackhole" ? "modo-blackhole" : "modo-sentenciado");
    overlay.querySelector(".egg-close").addEventListener("click", cerrarEfectoEspecial);
    const onEscape = e => {
        if (e.key === "Escape" && efectoEspecialActivo) {
            e.preventDefault(); e.stopImmediatePropagation(); cerrarEfectoEspecial();
        }
    };
    document.addEventListener("keydown", onEscape, true);
    quitarEscapeEspecial = () => document.removeEventListener("keydown", onEscape, true);
    if (reduced) overlay.classList.add("movimiento-reducido");
    overlay.querySelector(".egg-close").focus({preventScroll:true});
    if (tipo === "sentenciado" && !reduced) efectoEspecialTimer = setTimeout(() => overlay.classList.add("impactado"), 850);
    else if (tipo === "blackhole" && !reduced) overlay.classList.add("absorbiendo");
}

// ---------- Pantalla de bienvenida: se queda hasta que el usuario entra ----------
(function () {
    const intro = document.getElementById("intro");
    const entrar = document.getElementById("btnEntrar");
    if (!intro || !entrar) { document.body.classList.add("listo"); return; }
    const resto = [document.querySelector(".topbar"), document.getElementById("grafo"), document.querySelector(".dock")];
    resto.forEach((e) => e && e.setAttribute("inert", ""));
    entrar.focus();
    function salir() {
        if (intro.hidden) return;
        resto.forEach((e) => e && e.removeAttribute("inert"));
        document.body.classList.add("listo");
        intro.classList.add("saliendo");
        const rapido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(() => {
            intro.hidden = true;
            const m = document.getElementById("mensaje");
            if (m) m.focus();
        }, rapido ? 0 : 400);
    }
    entrar.addEventListener("click", salir);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") salir(); });
})();

// ---------- Efecto de descifrado al mostrar el resultado ----------
function efectoResultado() {
    const el = document.getElementById("resTexto");
    const final = el.textContent;
    if (!final || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const abc = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
    const total = 18;
    let paso = 0;
    clearInterval(efectoResultado.t);
    efectoResultado.t = setInterval(() => {
        paso++;
        const fijo = Math.floor((paso / total) * final.length);
        el.textContent = final.slice(0, fijo) +
            Array.from(final.slice(fijo), () => abc[Math.floor(Math.random() * abc.length)]).join("");
        if (paso >= total) { clearInterval(efectoResultado.t); el.textContent = final; }
    }, 40);
}

// ---------- Indicador en vivo de la validez de la clave ----------
(function () {
    const ids = ["k00", "k01", "k10", "k11"];
    const val = document.getElementById("detValor"), est = document.getElementById("detEstado");
    const bar = document.getElementById("detBarra"), caja = document.getElementById("detCaja");
    if (!val || !est || !bar || !caja) return;
    const leer = (id) => {
        const v = document.getElementById(id).value.trim();
        return /^-?\d+$/.test(v) ? mod27(Number(v)) : null;
    };
    function actualizar() {
        const v = ids.map(leer);
        if (v.includes(null)) {
            val.textContent = "—"; est.textContent = "Faltan números enteros";
            caja.dataset.estado = "vacio"; bar.style.width = "0%"; return;
        }
        const det = mod27(v[0] * v[3] - v[1] * v[2]);
        const g = mcd(det, N);
        val.textContent = det;
        est.textContent = g === 1 ? `Clave válida: mcd(${det}, 27) = 1` : `No invertible: mcd(${det}, 27) = ${g}`;
        caja.dataset.estado = g === 1 ? "ok" : "mal";
        bar.style.width = g === 1 ? "100%" : "18%";
    }
    ids.forEach((i) => document.getElementById(i).addEventListener("input", actualizar));
    actualizar();
})();


// ---------- Panel compacto de créditos ----------
(function () {
    const dialog = document.getElementById("dialogCreditos");
    const abrir = document.getElementById("btnCreditos");
    const cerrar = document.getElementById("cerrarCreditos");
    if (!dialog || !abrir || !cerrar) return;
    abrir.addEventListener("click", () => {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
    });
    cerrar.addEventListener("click", () => {
        if (typeof dialog.close === "function") dialog.close();
        else dialog.removeAttribute("open");
    });
    dialog.addEventListener("click", e => {
        if (e.target === dialog) dialog.close();
    });
})();
