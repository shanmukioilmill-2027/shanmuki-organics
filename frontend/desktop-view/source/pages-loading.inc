  function beginProductCardLoading() {
    const pending = [];
    const imageUrl = new URL('assets/img/card-loading-v106.svg', document.baseURI).href;
    const label = document.documentElement.classList.contains('lang-ta') || document.documentElement.lang === 'ta'
      ? 'பொருட்கள் ஏற்றப்படுகின்றன…' : 'Loading products…';
    function paint(host, count) {
      if (!host || host.querySelector('.so-market-card') || host.hasAttribute('data-v106-loading')) return;
      const oldBusy = host.getAttribute('aria-busy');
      host.setAttribute('data-v106-loading', '');
      host.setAttribute('aria-busy', 'true');
      const status = document.createElement('span');
      status.className = 'sr-only'; status.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);'; status.setAttribute('role', 'status'); status.textContent = label;
      const frag = document.createDocumentFragment(); frag.appendChild(status);
      for (let i = 0; i < count; i++) {
        const card = document.createElement('div');
        card.className = 'so-v106-loading-card'; card.setAttribute('aria-hidden', 'true');
        card.style.cssText = 'min-width:0;width:100%;pointer-events:none;';
        const img = document.createElement('img');
        img.src = imageUrl; img.alt = ''; img.decoding = 'async';
        img.style.cssText = 'display:block;width:100%;height:auto;aspect-ratio:180.941 / 280.576;';
        card.appendChild(img); frag.appendChild(card);
      }
      host.replaceChildren(frag);
      pending.push({host, oldBusy, status});
    }
    $$('[data-rail], [data-plist], [data-related], [data-recentrail]').forEach(function (host) {
      const limit = Number(host.getAttribute('data-limit'));
      const spec = host.getAttribute('data-rail') || '';
      const count = host.hasAttribute('data-plist') ? 6 :
        (limit > 0 ? Math.min(12, limit) : spec.startsWith('slugs:') ? Math.min(12, spec.slice(6).split(',').length) : 4);
      paint(host, count);
    });
    // Wishlist creates its actual product grid only after catalog data resolves.
    const wish = $('[data-wishwrap]');
    let temporaryWishGrid = null;
    if (wish && !wish.firstElementChild) {
      temporaryWishGrid = document.createElement('div'); temporaryWishGrid.className = 'pgrid pgrid--4';
      wish.appendChild(temporaryWishGrid); paint(temporaryWishGrid, 4);
    }
    return function finishProductCardLoading() {
      pending.forEach(function (entry) {
        const host = entry.host;
        if (host.contains(entry.status)) {
          entry.status.remove();
          host.querySelectorAll(':scope > .so-v106-loading-card').forEach(function (node) { node.remove(); });
          // A controller that rendered no cards must not leave an endless loading message.
          if (host.hasAttribute('data-plist') && !host.firstElementChild) {
            const message = document.createElement('p'); message.className = 'muted';
            message.setAttribute('role', 'status'); message.style.gridColumn = '1 / -1';
            message.textContent = document.documentElement.lang === 'ta' ? 'பொருட்களைக் காட்ட முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' : 'Products could not be displayed. Please refresh to retry.';
            host.appendChild(message);
          }
        }
        host.removeAttribute('data-v106-loading');
        if (entry.oldBusy === null) host.removeAttribute('aria-busy'); else host.setAttribute('aria-busy', entry.oldBusy);
      });
      if (temporaryWishGrid && temporaryWishGrid.isConnected) temporaryWishGrid.remove();
    };
  }

