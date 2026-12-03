/* ======================================================
   THANKS.exe | HOMENAGEM INTERATIVA ADS FMU
   PARTÍCULAS, ANIMAÇÃO 3D E PERSONALIZAÇÃO
====================================================== */

(() => {
    "use strict";

    /* --------------------------------------------------
       REFERÊNCIAS DO DOM
    -------------------------------------------------- */
    const canvas = document.getElementById("particles");
    const ctx = canvas.getContext("2d");
    const orbitalBg = document.getElementById("orbital-bg");

    const previewBar = document.getElementById("preview-bar");
    const previewPills = document.getElementById("preview-pills");
    const btnCopiarLink = document.getElementById("btn-copiar-link");

    const scenes = {
        intro: document.getElementById("cena-intro"),
        vitrine: document.getElementById("cena-vitrine"),
        homenagem: document.getElementById("cena-homenagem")
    };

    const introEyebrow = document.getElementById("intro-eyebrow");
    const introTimerFill = document.getElementById("intro-timer-fill");
    const btnPular = document.getElementById("btn-pular");

    const vitrineStage = document.getElementById("vitrine-stage");
    const vitrineCard = document.getElementById("vitrine-card");
    const terminalCode = document.getElementById("terminal-code");
    const btnAbrirHomenagem = document.getElementById("btn-abrir-homenagem");
    const btnReverIntro = document.getElementById("btn-rever-intro");

    const profIniciais = document.getElementById("prof-iniciais");
    const profNome = document.getElementById("prof-nome");
    const profDisciplinas = document.getElementById("prof-disciplinas");
    const profCaracteristicas = document.getElementById("prof-caracteristicas");
    const profMensagem = document.getElementById("prof-mensagem");
    const profNota = document.getElementById("prof-nota");

    const compileProgressWrap = document.getElementById("compile-progress-wrap");
    const compileBar = document.getElementById("compile-bar");
    const compileStatusText = document.getElementById("compile-status-text");
    const btnCompilar = document.getElementById("btn-compilar");
    const compileReward = document.getElementById("compile-reward");

    const btnVoltarVitrine = document.getElementById("btn-voltar-vitrine");
    const btnReverTudo = document.getElementById("btn-rever-tudo");

    /* --------------------------------------------------
       ESTADO DA APLICAÇÃO
    -------------------------------------------------- */
    const dadosProfessores = typeof professores !== "undefined" ? professores : {};
    const listaIds = Object.keys(dadosProfessores);

    const FALLBACK_PROF = {
        titulo: "Prof.",
        nome: "Querido(a) Professor(a)",
        disciplinas: ["Análise e Desenvolvimento de Sistemas"],
        caracteristicas: ["Dedicação", "Inspiração", "Generosidade"],
        mensagem: "Obrigado por fazer parte da nossa jornada e transformar conhecimento em futuro!",
        notaTurma: "Cada aula, orientação e incentivo deixou uma marca eterna na nossa turma de ADS."
    };

    let currentProfId = null;
    let isPreviewMode = false;
    let currentSceneKey = "intro";
    let introTimerId = null;
    let introProgressInterval = null;
    let typingTimerId = null;
    let sceneHideTimerId = null;
    let sceneShowTimerId = null;
    let compileIntervalId = null;
    let compiledAlready = false;

    /* --------------------------------------------------
       UTILITÁRIOS DE PERSONALIZAÇÃO
    -------------------------------------------------- */
    function resolveUrlProfessorId() {
        const params = new URLSearchParams(window.location.search);
        const queryId = params.get("id") || params.get("p") || params.get("prof");
        if (queryId) return queryId.trim();

        const hash = window.location.hash.replace("#", "").trim();
        if (hash) return hash;

        return null;
    }

    function getProfessorData(id) {
        if (id && dadosProfessores[id]) {
            return dadosProfessores[id];
        }
        return FALLBACK_PROF;
    }

    function getDisplayName(prof) {
        if (!prof || !prof.nome) return "Professor(a)";
        return prof.titulo ? `${prof.titulo} ${prof.nome}` : prof.nome;
    }

    function getInitials(nome) {
        const parts = (nome || "AD").trim().split(/\s+/);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function applyProfessorToDOM(id) {
        currentProfId = id;
        const prof = getProfessorData(id);
        const displayName = getDisplayName(prof);

        document.title = `THANKS.exe | Para ${displayName}`;
        introEyebrow.textContent = id && dadosProfessores[id]
            ? `PARA ${displayName.toUpperCase()} • ADS FMU`
            : "A MESSAGE FROM ADS • FMU";

        profIniciais.textContent = getInitials(prof.nome);
        profNome.textContent = displayName;
        profMensagem.textContent = prof.mensagem;
        profNota.textContent = prof.notaTurma ||
            "Seu compromisso em ensinar com paciência e propósito inspirou toda a nossa turma.";

        // Disciplinas interativas
        profDisciplinas.innerHTML = "";
        (prof.disciplinas || []).forEach((disc) => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "tag-item";
            chip.textContent = `</> ${disc}`;
            chip.addEventListener("click", (ev) => {
                pulseChip(chip, ev, false);
            });
            profDisciplinas.appendChild(chip);
        });

        // Características interativas
        profCaracteristicas.innerHTML = "";
        (prof.caracteristicas || []).forEach((carac) => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "trait-item";
            chip.textContent = `✦ ${carac}`;
            chip.addEventListener("click", (ev) => {
                pulseChip(chip, ev, true);
            });
            profCaracteristicas.appendChild(chip);
        });

        // Atualiza botões do modo prévia, se ativo
        if (isPreviewMode) {
            previewPills.querySelectorAll(".preview-pill").forEach((pill) => {
                pill.classList.toggle("active", pill.dataset.id === id);
            });
        }

        resetCompileState();
    }

    function pulseChip(el, ev, withSymbols) {
        el.classList.remove("sparked");
        void el.offsetWidth;
        el.classList.add("sparked");

        const rect = el.getBoundingClientRect();
        const x = ev.clientX || rect.left + rect.width / 2;
        const y = ev.clientY || rect.top + rect.height / 2;
        emitBurst(x, y, 16, withSymbols);
    }

    function setupPreviewBar() {
        if (!isPreviewMode || listaIds.length === 0) {
            previewBar.hidden = true;
            return;
        }

        previewBar.hidden = false;
        previewPills.innerHTML = "";

        listaIds.forEach((id) => {
            const prof = dadosProfessores[id];
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "preview-pill";
            btn.dataset.id = id;
            btn.textContent = `${id} · ${prof.nome}`;
            btn.addEventListener("click", () => {
                applyProfessorToDOM(id);
                if (currentSceneKey === "vitrine") {
                    startTerminalTyping();
                }
                emitBurst(window.innerWidth / 2, 60, 14, false);
            });
            previewPills.appendChild(btn);
        });

        btnCopiarLink.addEventListener("click", copyPersonalLink);
    }

    function copyPersonalLink() {
        const url = new URL(window.location.href);
        url.search = "";
        url.hash = "";
        if (currentProfId) {
            url.searchParams.set("id", currentProfId);
        }
        const finalUrl = url.toString();

        const showCopied = () => {
            const original = "📋 Copiar link";
            btnCopiarLink.textContent = `✓ Link ?id=${currentProfId} copiado!`;
            setTimeout(() => {
                btnCopiarLink.textContent = original;
            }, 2200);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(finalUrl).then(showCopied).catch(() => {
                fallbackCopy(finalUrl);
                showCopied();
            });
        } else {
            fallbackCopy(finalUrl);
            showCopied();
        }
    }

    function fallbackCopy(text) {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try {
            document.execCommand("copy");
        } catch (_) {
            // Ignora falha silenciosamente caso bloqueado
        }
        document.body.removeChild(area);
    }

    /* --------------------------------------------------
       PARTÍCULAS ESPACIAIS E EXPLOSÕES INTERATIVAS
    -------------------------------------------------- */
    let particles = [];
    let bursts = [];
    let width = window.innerWidth;
    let height = window.innerHeight;
    const pointer = { x: null, y: null };
    const BURST_SYMBOLS = ["♥", "★", "</>", "{ }", "✦"];

    function resizeCanvas() {
        width = window.innerWidth;
        height = window.innerHeight;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = width * ratio;
        canvas.height = height * ratio;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function createParticles() {
        const count = width < 640 ? 42 : 80;
        particles = [];
        for (let i = 0; i < count; i++) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                radius: Math.random() * 1.9 + 0.6,
                speedX: (Math.random() - 0.5) * 0.36,
                speedY: (Math.random() - 0.5) * 0.36
            });
        }
    }

    function emitBurst(x, y, count = 20, withSymbols = false) {
        const colors = ["#B99AFF", "#8CE6C0", "#67E8F9", "#F5F0FF", "#792BDB"];
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
            const speed = Math.random() * 3.6 + 1.4;
            const isSymbol = withSymbols && i % 4 === 0;
            bursts.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 0.8,
                alpha: 1,
                decay: Math.random() * 0.015 + 0.014,
                size: isSymbol ? 13 : Math.random() * 2.8 + 1.5,
                color: colors[i % colors.length],
                symbol: isSymbol ? BURST_SYMBOLS[i % BURST_SYMBOLS.length] : null
            });
        }
    }

    function animateCanvas() {
        ctx.clearRect(0, 0, width, height);

        const connectionDistance = width < 640 ? 95 : 130;

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += p.speedX;
            p.y += p.speedY;

            // Suave atração ao ponteiro
            if (pointer.x !== null && pointer.y !== null) {
                const dxp = pointer.x - p.x;
                const dyp = pointer.y - p.y;
                const distP = Math.hypot(dxp, dyp);
                if (distP > 12 && distP < 150) {
                    p.x += dxp * 0.0025;
                    p.y += dyp * 0.0025;
                }
            }

            if (p.x < 0) p.x = width;
            if (p.x > width) p.x = 0;
            if (p.y < 0) p.y = height;
            if (p.y > height) p.y = 0;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = "#B99AFF";
            ctx.shadowBlur = 10;
            ctx.shadowColor = "#792BDB";
            ctx.fill();
            ctx.shadowBlur = 0;

            for (let j = i + 1; j < particles.length; j++) {
                const other = particles[j];
                const dx = p.x - other.x;
                const dy = p.y - other.y;
                const dist = Math.hypot(dx, dy);

                if (dist < connectionDistance) {
                    const opacity = (1 - dist / connectionDistance) * 0.34;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(other.x, other.y);
                    ctx.strokeStyle = `rgba(153, 105, 255, ${opacity})`;
                    ctx.lineWidth = 0.7;
                    ctx.stroke();
                }
            }
        }

        // Partículas de explosão interativa
        for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i];
            b.x += b.vx;
            b.y += b.vy;
            b.vy += 0.04;
            b.alpha -= b.decay;

            if (b.alpha <= 0) {
                bursts.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.globalAlpha = b.alpha;
            ctx.fillStyle = b.color;
            ctx.shadowBlur = 10;
            ctx.shadowColor = b.color;

            if (b.symbol) {
                ctx.font = `600 ${b.size}px "JetBrains Mono", monospace`;
                ctx.fillText(b.symbol, b.x, b.y);
            } else {
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        requestAnimationFrame(animateCanvas);
    }

    /* --------------------------------------------------
       NAVEGAÇÃO ENTRE CENAS E ANIMAÇÕES
    -------------------------------------------------- */
    function clearSceneTimers() {
        if (introTimerId) {
            clearTimeout(introTimerId);
            introTimerId = null;
        }
        if (introProgressInterval) {
            clearInterval(introProgressInterval);
            introProgressInterval = null;
        }
        if (typingTimerId) {
            clearTimeout(typingTimerId);
            typingTimerId = null;
        }
        if (sceneHideTimerId) {
            clearTimeout(sceneHideTimerId);
            sceneHideTimerId = null;
        }
        if (sceneShowTimerId) {
            clearTimeout(sceneShowTimerId);
            sceneShowTimerId = null;
        }
    }

    function goToScene(targetKey) {
        clearSceneTimers();

        const prevScene = scenes[currentSceneKey];
        const nextScene = scenes[targetKey];
        if (!nextScene) return;

        Object.entries(scenes).forEach(([key, el]) => {
            if (key !== currentSceneKey && key !== targetKey) {
                el.hidden = true;
                el.classList.remove("active", "leaving");
            }
        });

        if (prevScene && prevScene !== nextScene) {
            prevScene.classList.remove("active");
            prevScene.classList.add("leaving");
            sceneHideTimerId = setTimeout(() => {
                prevScene.hidden = true;
                prevScene.classList.remove("leaving");
            }, 320);
        }

        currentSceneKey = targetKey;

        // Mostra fundo orbital (Imagem 2) na cena da homenagem
        orbitalBg.classList.toggle("visible", targetKey === "homenagem");

        sceneShowTimerId = setTimeout(() => {
            nextScene.hidden = false;
            nextScene.classList.remove("leaving");
            void nextScene.offsetWidth;
            nextScene.classList.add("active");
            window.scrollTo({ top: 0, behavior: "smooth" });

            if (targetKey === "intro") {
                startIntroSequence();
            } else if (targetKey === "vitrine") {
                startTerminalTyping();
            }
        }, prevScene && prevScene !== nextScene ? 280 : 0);
    }

    function startIntroSequence() {
        const duration = 4200;
        const startTime = performance.now();
        introTimerFill.style.width = "0%";

        introProgressInterval = setInterval(() => {
            const elapsed = performance.now() - startTime;
            const pct = Math.min(100, (elapsed / duration) * 100);
            introTimerFill.style.width = `${pct}%`;
        }, 50);

        introTimerId = setTimeout(() => {
            goToScene("vitrine");
        }, duration);
    }

    /* --------------------------------------------------
       TERMINAL HOLOGRÁFICO (TYPEWRITER)
    -------------------------------------------------- */
    function buildTerminalTokens(prof) {
        const displayName = getDisplayName(prof);
        const mainTrait = (prof.caracteristicas && prof.caracteristicas[0]) || "inspiração";

        return [
            { cls: "tok-kw", text: "const " },
            { cls: "", text: "gratitude = {\n" },
            { cls: "tok-key", text: "  para" },
            { cls: "", text: ": " },
            { cls: "tok-str", text: `"${displayName}"` },
            { cls: "", text: ",\n" },
            { cls: "tok-key", text: "  knowledge" },
            { cls: "", text: ": " },
            { cls: "tok-str", text: `"infinite"` },
            { cls: "", text: ",\n" },
            { cls: "tok-key", text: "  essence" },
            { cls: "", text: ": " },
            { cls: "tok-str", text: `"${mainTrait.toLowerCase()}"` },
            { cls: "", text: "\n};\n" },
            { cls: "tok-cmt", text: "// Obrigado por ensinar!" }
        ];
    }

    function startTerminalTyping() {
        if (typingTimerId) clearTimeout(typingTimerId);
        const prof = getProfessorData(currentProfId);
        const tokens = buildTerminalTokens(prof);

        let tokenIndex = 0;
        let charIndex = 0;
        let renderedHtml = "";

        terminalCode.innerHTML = '<span class="terminal-cursor"></span>';

        function step() {
            if (tokenIndex >= tokens.length) {
                terminalCode.innerHTML = `${renderedHtml}<span class="terminal-cursor"></span>`;
                return;
            }

            const tok = tokens[tokenIndex];
            const chunkSize = 2;
            charIndex += chunkSize;

            if (charIndex >= tok.text.length) {
                const fullEscaped = escapeHtml(tok.text);
                renderedHtml += tok.cls
                    ? `<span class="${tok.cls}">${fullEscaped}</span>`
                    : fullEscaped;
                tokenIndex++;
                charIndex = 0;
            } else {
                const partialEscaped = escapeHtml(tok.text.slice(0, charIndex));
                const partialHtml = tok.cls
                    ? `<span class="${tok.cls}">${partialEscaped}</span>`
                    : partialEscaped;
                terminalCode.innerHTML = `${renderedHtml}${partialHtml}<span class="terminal-cursor"></span>`;
                typingTimerId = setTimeout(step, 26);
                return;
            }

            terminalCode.innerHTML = `${renderedHtml}<span class="terminal-cursor"></span>`;
            typingTimerId = setTimeout(step, 24);
        }

        typingTimerId = setTimeout(step, 250);
    }

    /* --------------------------------------------------
       INTERAÇÃO 3D NA VITRINE (MOUSE + TOQUE)
    -------------------------------------------------- */
    function updateVitrineTilt(clientX, clientY) {
        const rect = vitrineStage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const normX = (clientX - rect.left) / rect.width - 0.5;
        const normY = (clientY - rect.top) / rect.height - 0.5;

        const rotateY = (normX * 16).toFixed(2);
        const rotateX = (-normY * 14).toFixed(2);

        vitrineCard.style.setProperty("--rx", `${rotateX}deg`);
        vitrineCard.style.setProperty("--ry", `${rotateY}deg`);
    }

    function resetVitrineTilt() {
        vitrineCard.style.setProperty("--rx", "0deg");
        vitrineCard.style.setProperty("--ry", "0deg");
    }

    vitrineStage.addEventListener("pointermove", (ev) => {
        updateVitrineTilt(ev.clientX, ev.clientY);
    });

    vitrineStage.addEventListener("pointerleave", resetVitrineTilt);

    vitrineStage.addEventListener("click", (ev) => {
        emitBurst(ev.clientX, ev.clientY, 22, true);
    });

    /* --------------------------------------------------
       COMPILAR GRATIDÃO (CENA 3)
    -------------------------------------------------- */
    function resetCompileState() {
        if (compileIntervalId) {
            clearInterval(compileIntervalId);
            compileIntervalId = null;
        }
        compiledAlready = false;
        compileProgressWrap.hidden = true;
        compileBar.style.width = "0%";
        compileStatusText.textContent = "Compilando gratidão... 0%";
        btnCompilar.disabled = false;
        btnCompilar.textContent = "✨ Executar THANKS.exe";
        compileReward.hidden = true;
    }

    function runCompileCelebration() {
        if (compiledAlready) {
            emitBurst(window.innerWidth / 2, window.innerHeight * 0.45, 36, true);
            return;
        }

        compiledAlready = true;
        btnCompilar.disabled = true;
        compileProgressWrap.hidden = false;

        let pct = 0;
        compileIntervalId = setInterval(() => {
            pct += 5;
            compileBar.style.width = `${pct}%`;

            if (pct < 45) {
                compileStatusText.textContent = `Carregando memórias de ADS... ${pct}%`;
            } else if (pct < 85) {
                compileStatusText.textContent = `Empacotando agradecimentos... ${pct}%`;
            } else {
                compileStatusText.textContent = `✓ Build concluído com sucesso! ${pct}%`;
            }

            if (pct >= 100) {
                clearInterval(compileIntervalId);
                compileIntervalId = null;
                btnCompilar.disabled = false;
                btnCompilar.textContent = "🎉 Celebrar novamente!";
                compileReward.hidden = false;

                // Explosão tripla comemorativa
                emitBurst(window.innerWidth * 0.3, window.innerHeight * 0.45, 28, true);
                setTimeout(() => emitBurst(window.innerWidth * 0.7, window.innerHeight * 0.4, 28, true), 160);
                setTimeout(() => emitBurst(window.innerWidth * 0.5, window.innerHeight * 0.3, 34, true), 320);
            }
        }, 35);
    }

    /* --------------------------------------------------
       EVENTOS GLOBAIS E BOTÕES
    -------------------------------------------------- */
    window.addEventListener("pointermove", (ev) => {
        pointer.x = ev.clientX;
        pointer.y = ev.clientY;
    }, { passive: true });

    window.addEventListener("pointerleave", () => {
        pointer.x = null;
        pointer.y = null;
    });

    window.addEventListener("resize", () => {
        resizeCanvas();
        createParticles();
    });

    btnPular.addEventListener("click", (ev) => {
        emitBurst(ev.clientX || width / 2, ev.clientY || height / 2, 18, false);
        goToScene("vitrine");
    });

    btnAbrirHomenagem.addEventListener("click", (ev) => {
        emitBurst(ev.clientX || width / 2, ev.clientY || height / 2, 26, true);
        goToScene("homenagem");
    });

    btnReverIntro.addEventListener("click", () => {
        goToScene("intro");
    });

    btnVoltarVitrine.addEventListener("click", () => {
        goToScene("vitrine");
    });

    btnReverTudo.addEventListener("click", () => {
        goToScene("intro");
    });

    btnCompilar.addEventListener("click", runCompileCelebration);

    /* --------------------------------------------------
       INICIALIZAÇÃO
    -------------------------------------------------- */
    function init() {
        resizeCanvas();
        createParticles();
        animateCanvas();

        const urlId = resolveUrlProfessorId();
        if (urlId) {
            isPreviewMode = false;
            applyProfessorToDOM(urlId);
        } else {
            isPreviewMode = true;
            const defaultId = listaIds[0] || null;
            setupPreviewBar();
            applyProfessorToDOM(defaultId);
        }

        startIntroSequence();
    }

    init();
})();
