/* movimento.js — motor leve comum às landing pages (degrau 1 da /siteskroll: CSS nativo + IntersectionObserver).
   Regras da casa: só transform/opacity; estado escondido só com a classe .js; modo calmo pelo botão
   "Reduzir animações" (guardado no localStorage). Animação vale para todos: o prefers-reduced-motion
   do sistema NÃO desliga nada aqui (o opt-out é o botão). */
(() => {
  const raiz = document.documentElement;
  const calmo = () => raiz.dataset.movimento === 'calmo';

  /* 1. Botão "Reduzir animações" */
  const botoes = document.querySelectorAll('[data-botao-movimento]');
  const pintar = () => botoes.forEach((b) => b.setAttribute('aria-pressed', String(calmo())));
  botoes.forEach((b) => b.addEventListener('click', () => {
    raiz.dataset.movimento = calmo() ? 'completo' : 'calmo';
    try { localStorage.setItem('movimento', raiz.dataset.movimento); } catch (e) {}
    pintar();
  }));
  pintar();

  /* 2. Revelar ao entrar na tela */
  const revelar = new IntersectionObserver((itens) => {
    itens.forEach((it) => {
      if (!it.isIntersecting) return;
      it.target.classList.add('visto');
      revelar.unobserve(it.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  document.querySelectorAll('[data-revela]').forEach((el) => revelar.observe(el));

  /* 3. Contadores: o número final já está no HTML; ao aparecer, conta de 0 até ele */
  const fmt = (n, casas) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  const contar = (el) => {
    const alvo = parseFloat(el.dataset.conta);
    if (Number.isNaN(alvo)) return;
    const casas = Number(el.dataset.casas || 0);
    const dur = 1500;
    const t0 = performance.now();
    const passo = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(alvo * e, casas);
      if (p < 1) requestAnimationFrame(passo); else el.textContent = fmt(alvo, casas);
    };
    requestAnimationFrame(passo);
  };
  const contadores = new IntersectionObserver((itens) => {
    itens.forEach((it) => {
      if (!it.isIntersecting) return;
      contar(it.target);
      contadores.unobserve(it.target);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-conta]').forEach((el) => contadores.observe(el));

  /* 4. Topo sólido depois do herói e barra de inscrição no celular */
  const heroi = document.querySelector('[data-heroi]');
  const final = document.querySelector('[data-cta-final]');
  const topo = document.querySelector('.topo');
  const barra = document.querySelector('.barra-cta');
  let heroiVisivel = true, finalVisivel = false;
  const atualizar = () => {
    topo?.classList.toggle('topo--solido', !heroiVisivel);
    if (barra) {
      const mostrar = !heroiVisivel && !finalVisivel;
      barra.classList.toggle('barra-cta--ativa', mostrar);
      barra.toggleAttribute('inert', !mostrar);
    }
  };
  if (heroi) new IntersectionObserver(([it]) => { heroiVisivel = it.isIntersecting; atualizar(); }, { rootMargin: '-80px 0px 0px 0px' }).observe(heroi);
  if (final) new IntersectionObserver(([it]) => { finalVisivel = it.isIntersecting; atualizar(); }).observe(final);
  atualizar();

  /* 5. Menu do celular */
  const abre = document.querySelector('[data-menu-abre]');
  const menu = document.getElementById('menu-principal');
  if (abre && menu) {
    const fechar = () => { abre.setAttribute('aria-expanded', 'false'); menu.classList.remove('menu--aberto'); };
    abre.addEventListener('click', () => {
      const aberto = abre.getAttribute('aria-expanded') === 'true';
      abre.setAttribute('aria-expanded', String(!aberto));
      menu.classList.toggle('menu--aberto', !aberto);
    });
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', fechar));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
  }

  /* 6. Galeria horizontal: teclado e foco nunca ficam fora da tela */
  document.querySelectorAll('.trilho').forEach((trilho) => {
    trilho.addEventListener('focusin', (e) => e.target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }));
  });

  /* 8. Camadas que seguem o ponteiro (herói, colagem, foto 3D, chamada final). Só mouse e modo completo. */
  const finoPonteiro = matchMedia('(hover: hover) and (pointer: fine)');
  document.querySelectorAll('[data-ponteiro]').forEach((el) => {
    let raf = 0;
    const definir = (x, y) => { el.style.setProperty('--px', x.toFixed(3)); el.style.setProperty('--py', y.toFixed(3)); };
    el.addEventListener('pointermove', (e) => {
      if (!finoPonteiro.matches || calmo()) return;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = ((e.clientY - r.top) / r.height) * 2 - 1;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => definir(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))));
    });
    el.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); definir(0, 0); });
  });

  /* 9. Luz que segue o ponteiro nos cartões */
  document.querySelectorAll('[data-luz]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--sx', `${e.clientX - r.left}px`);
      el.style.setProperty('--sy', `${e.clientY - r.top}px`);
    });
  });

  /* 10. Trajetória: a linha se preenche com a rolagem e as etapas acendem */
  const trajs = [...document.querySelectorAll('[data-traj]')];
  if (trajs.length) {
    let pendente = false;
    const atualizarTraj = () => {
      pendente = false;
      const vh = innerHeight;
      trajs.forEach((t) => {
        const r = t.getBoundingClientRect();
        const p = calmo() ? 1 : Math.max(0, Math.min(1, (vh * 0.78 - r.top) / (r.height + vh * 0.25)));
        t.style.setProperty('--p', p.toFixed(3));
        const itens = t.querySelectorAll('[data-etapa]');
        itens.forEach((li, i) => li.classList.toggle('aceso', p >= (i + 0.35) / itens.length));
      });
    };
    addEventListener('scroll', () => { if (!pendente) { pendente = true; requestAnimationFrame(atualizarTraj); } }, { passive: true });
    addEventListener('resize', atualizarTraj);
    atualizarTraj();
  }

  /* 11. Órbita de áreas da carreira */
  document.querySelectorAll('[data-orbita]').forEach((orb) => {
    const titulo = orb.querySelector('[data-orbita-titulo]');
    const sub = orb.querySelector('[data-orbita-sub]');
    const ico = orb.querySelector('[data-orbita-ico]');
    const modelos = orb.querySelector('[data-orbita-icones]');
    const original = { t: titulo.textContent, s: sub.textContent, i: ico.innerHTML };
    const iconeDe = (nome) => modelos?.content.querySelector(`[data-nome="${nome}"]`)?.innerHTML || '';
    const raios = orb.querySelectorAll('[data-raio]');
    const botoes = orb.querySelectorAll('.orb__item');
    const ativar = (b) => {
      botoes.forEach((x) => x.classList.toggle('ativo', x === b));
      raios.forEach((r) => r.classList.toggle('ativo', b && r.dataset.raio === b.dataset.i));
      if (b) { titulo.textContent = b.dataset.area; sub.textContent = 'Uma das áreas de atuação'; ico.innerHTML = iconeDe(b.dataset.ico) || original.i; }
      else { titulo.textContent = original.t; sub.textContent = original.s; ico.innerHTML = original.i; }
    };
    botoes.forEach((b) => {
      b.addEventListener('pointerenter', () => ativar(b));
      b.addEventListener('focus', () => ativar(b));
      b.addEventListener('click', () => ativar(b));
    });
    orb.addEventListener('pointerleave', () => ativar(null));
    orb.addEventListener('focusout', (e) => { if (!orb.contains(e.relatedTarget)) ativar(null); });
  });

  /* 12. Contagem regressiva até o fim das inscrições */
  document.querySelectorAll('[data-contagem]').forEach((el) => {
    const alvo = new Date(el.dataset.contagem).getTime();
    const campos = { d: el.querySelector('[data-c="d"]'), h: el.querySelector('[data-c="h"]'), m: el.querySelector('[data-c="m"]'), s: el.querySelector('[data-c="s"]') };
    const dois = (n) => String(n).padStart(2, '0');
    const tique = () => {
      let falta = Math.max(0, alvo - Date.now());
      const d = Math.floor(falta / 864e5); falta -= d * 864e5;
      const h = Math.floor(falta / 36e5); falta -= h * 36e5;
      const m = Math.floor(falta / 6e4); falta -= m * 6e4;
      const s = Math.floor(falta / 1e3);
      campos.d.textContent = d; campos.h.textContent = dois(h); campos.m.textContent = dois(m); campos.s.textContent = dois(s);
    };
    tique();
    setInterval(tique, 1000);
  });

  /* 13. Seletor "qual caminho é o seu?" */
  document.querySelectorAll('[data-seletor]').forEach((sel) => {
    const secao = sel.closest('section');
    const cams = secao.querySelectorAll('[data-caminho]');
    sel.querySelectorAll('[data-escolha]').forEach((b) => b.addEventListener('click', () => {
      sel.querySelectorAll('[data-escolha]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      cams.forEach((c) => {
        const escolhido = c.dataset.caminho === b.dataset.escolha;
        c.classList.toggle('destacado', escolhido);
        c.classList.toggle('apagado', !escolhido);
        c.classList.toggle('indicado', escolhido);
      });
    }));
  });

  /* 14. Botão "voltar ao topo": aparece quando o rodapé chega à tela */
  const volta = document.querySelector('[data-volta-topo]');
  const rodape = document.querySelector('.rodape');
  if (volta && rodape) {
    new IntersectionObserver(([it]) => {
      volta.classList.toggle('volta-topo--ativa', it.isIntersecting);
      volta.toggleAttribute('inert', !it.isIntersecting);
    }, { rootMargin: '0px 0px 120px 0px' }).observe(rodape);
    volta.addEventListener('click', () => {
      scrollTo({ top: 0, behavior: calmo() ? 'auto' : 'smooth' });
      document.querySelector('.marca')?.focus({ preventScroll: true });
    });
  }

  /* 15. Filtro da produção docente: destaca um tipo e apaga os outros */
  document.querySelectorAll('[data-filtros]').forEach((grupo) => {
    const secao = grupo.closest('section');
    const itens = secao.querySelectorAll('[data-prod] [data-cat]');
    grupo.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
      const cat = b.dataset.filtro;
      grupo.querySelectorAll('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      itens.forEach((it) => {
        const dentro = cat === 'todos' || it.dataset.cat === cat;
        it.classList.toggle('apagado', !dentro);
        it.classList.toggle('realce', dentro && cat !== 'todos');
      });
    }));
  });

  /* 7. Ano no rodapé */
  document.querySelectorAll('[data-ano]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
