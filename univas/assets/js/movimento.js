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

  /* 7. Ano no rodapé */
  document.querySelectorAll('[data-ano]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
