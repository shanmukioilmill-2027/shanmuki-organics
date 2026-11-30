/* Shanmuki Organics — approved customer reviews, photo uploads and ratings.
 * Public photos are served as short-lived signed URLs from a PRIVATE bucket.
 * No unapproved review/photo is shown to the public. */
(function () {
  'use strict';
  if (document.body?.dataset.page !== 'product') return;
  var host = document.querySelector('[data-pdp]');
  if (!host) return;
  var slug = new URLSearchParams(location.search).get('p');
  var initialized = new WeakSet();
  var BUCKET = 'shanmuga-review-photos';
  var MAX_PHOTOS = 3;
  var MAX_SOURCE = 8 * 1024 * 1024;
  var MAX_UPLOAD = 3 * 1024 * 1024;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  }
  function stars(value) {
    var n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }
  function message(box, text, state) {
    box.textContent = text;
    box.dataset.state = state || '';
    box.hidden = !text;
  }
  async function getClient() {
    if (typeof window.__soEnsureSupabase !== 'function') throw new Error('Supabase not configured');
    await window.__soEnsureSupabase();
    var api = window.SupabaseClient;
    if (!api?.from || !api.auth || !api.storage) throw new Error('Supabase unavailable');
    return api;
  }
  function build(panel) {
    panel.innerHTML = '<section class="so-reviews" aria-label="Customer product reviews">' +
      '<div class="so-reviews__overview">' +
      '<div class="so-reviews__overview-score"><b class="so-reviews__average">—</b>' +
      '<span class="so-reviews__stars" data-so-main-stars aria-label="Average stars">☆☆☆☆☆</span>' +
      '<span class="so-reviews__count" data-so-total>Loading customer ratings…</span></div>' +
      '<div class="so-reviews__breakdown" data-so-breakdown aria-label="Ratings by star"></div></div>' +
      '<div class="so-reviews__grid">' +
      '<div class="so-reviews__listarea"><div class="so-reviews__listhead"><div><h3 class="so-reviews__heading">Review List · வாடிக்கையாளர் மதிப்புரைகள்</h3>' +
      '<p class="so-reviews__small">Reviews and customer photos appear after approval.</p></div>' +
      '<label class="so-reviews__sort">Sort by <select data-so-sort><option value="newest">Newest</option><option value="highest">Highest rated</option><option value="lowest">Lowest rated</option></select></label></div>' +
      '<div data-so-review-list role="list"><p class="so-reviews__empty">Loading reviews…</p></div>' +
      '<div class="so-reviews__pager" data-so-pager hidden><button type="button" data-so-prev>Previous</button><span data-so-page-label></span><button type="button" data-so-next>Next</button></div></div>' +
      '<div class="so-reviews__formbox"><h3 class="so-reviews__heading">Write a Review · மதிப்புரை எழுதுங்கள்</h3>' +
      '<p class="so-reviews__small">Rate this product and share up to 3 photos. All submissions require approval.</p>' +
      '<form data-so-review-form novalidate>' +
      '<label class="so-reviews__label" id="so-r-label">Your rating *</label>' +
      '<div class="so-reviews__starbuttons" role="group" aria-labelledby="so-r-label">' +
      [1,2,3,4,5].map(function (n) { return '<button class="so-reviews__starbtn" type="button" data-so-star="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '" aria-pressed="false">★</button>'; }).join('') + '</div>' +
      '<div class="so-reviews__field"><label class="so-reviews__label" for="so-rev-title">Review title *</label>' +
      '<input id="so-rev-title" name="title" maxlength="100" required placeholder="E.g. Excellent quality"></div>' +
      '<div class="so-reviews__field"><label class="so-reviews__label" for="so-rev-comment">Your review *</label>' +
      '<textarea id="so-rev-comment" name="comment" required minlength="10" maxlength="1500" placeholder="Write about your experience…"></textarea></div>' +
      '<div class="so-reviews__field"><label class="so-reviews__label" for="so-review-photos">Product photos · தயாரிப்பு புகைப்படங்கள் (optional)</label>' +
      '<input type="file" id="so-review-photos" accept="image/jpeg,image/png,image/webp" multiple>' +
      '<p class="so-reviews__small">Up to 3 JPG/PNG/WebP photos (8 MB original limit each). Images are optimized before upload. Avoid personal details in photos.</p>' +
      '<div class="so-reviews__upload-preview" data-so-photo-preview></div></div>' +
      '<p data-so-auth class="so-reviews__small" aria-live="polite">Checking login…</p>' +
      '<button data-so-submit class="so-reviews__submit" disabled>Submit Review · மதிப்புரை சமர்ப்பிக்க</button>' +
      '<p data-so-message class="so-reviews__message" role="status" aria-live="polite" hidden></p>' +
      '</form></div></div></section>';
  }
  function renderBreakdown(panel, numbers, total) {
    var area = panel.querySelector('[data-so-breakdown]');
    area.innerHTML = [5,4,3,2,1].map(function (star) {
      var count = Number(numbers[star] || 0);
      var percent = total ? 100 * count / total : 0;
      return '<div class="so-reviews__bar" aria-label="' + star + ' stars: ' + count + ' reviews">' +
        '<span>' + star + ' ★</span><div class="so-reviews__bartrack"><span style="width:' + percent.toFixed(2) + '%"></span></div>' +
        '<span>' + count + '</span></div>';
    }).join('');
  }
  function updateSummary(panel, summary, breakdown) {
    var count = Math.max(0, Number(summary.reviews_count || summary.count || 0));
    var average = count ? Number(summary.rating || 0) : 0;
    panel.querySelector('.so-reviews__average').textContent = count ? average.toFixed(1) : '—';
    panel.querySelector('[data-so-main-stars]').textContent = stars(average);
    panel.querySelector('[data-so-total]').textContent = count + ' customer review' + (count === 1 ? '' : 's');
    renderBreakdown(panel, breakdown, count);
    var tab = host.querySelector('[data-tab="r"]');
    if (tab) tab.textContent = 'Reviews (' + count + ')';
    var meta = host.querySelector('.pdp__meta');
    if (meta && meta.children.length >= 2) {
      if (window.App && typeof window.App.stars === 'function') meta.children[0].outerHTML = window.App.stars(average, 'stars--lg');
      meta.children[1].textContent = (count ? average.toFixed(1) : '—') + ' · ' + count + ' reviews';
    }
  }
  async function signedPhotos(api, paths) {
    if (!Array.isArray(paths) || !paths.length) return [];
    var results = await Promise.all(paths.slice(0, MAX_PHOTOS).map(async function (path) {
      if (typeof path !== 'string' || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/i.test(path)) return '';
      var result = await api.storage.from(BUCKET).createSignedUrl(path, 1800);
      return result.error ? '' : result.data?.signedUrl || '';
    }));
    return results.filter(function (url) { return /^https:\/\//i.test(url); });
  }
  async function drawList(panel, api, product, page, sort) {
    var list = panel.querySelector('[data-so-review-list]');
    var pager = panel.querySelector('[data-so-pager]');
    list.innerHTML = '<p class="so-reviews__small">Loading approved reviews…</p>';
    var total = Math.max(0, Number(product.reviews_count || 0));
    var ordering = sort === 'highest' ? { field:'rating', ascending:false } :
      sort === 'lowest' ? { field:'rating', ascending:true } : { field:'created_at', ascending:false };
    var response = await api.from('reviews')
      .select('id,rating,title,comment,reviewer_name,created_at,photo_paths')
      .eq('product_id', product.id).eq('approved',true)
      .order(ordering.field, {ascending: ordering.ascending})
      .order('created_at', {ascending:false})
      .range(page * 10, page * 10 + 9);
    if (response.error) throw response.error;
    var rows = response.data || [];
    if (!rows.length) list.innerHTML = '<p class="so-reviews__empty">No approved reviews yet. Be the first to share your experience.</p>';
    else {
      var photos = await Promise.all(rows.map(function (r) { return signedPhotos(api,r.photo_paths); }));
      list.innerHTML = rows.map(function (r, i) {
        var date = r.created_at ? new Date(r.created_at) : null;
        var dateLabel = date && !isNaN(date.getTime()) ? date.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '';
        var name = String(r.reviewer_name || 'Customer');
        var initial = esc(name.charAt(0).toUpperCase() || 'C');
        return '<article class="so-reviews__item" role="listitem"><div class="so-reviews__itemhead">' +
          '<div class="so-reviews__person"><span class="so-reviews__avatar" aria-hidden="true">' + initial + '</span>' +
          '<div><b>' + esc(name) + '</b><span class="so-reviews__verified">Customer review</span></div></div>' +
          '<time>' + esc(dateLabel) + '</time></div>' +
          '<span class="so-reviews__stars so-reviews__itemstars" aria-label="' + Number(r.rating) + ' out of 5 stars">' + stars(r.rating) + '</span>' +
          (r.title ? '<h4>' + esc(r.title) + '</h4>' : '') + '<p>' + esc(r.comment || '') + '</p>' +
          (photos[i].length ? '<div class="so-reviews__photos">' + photos[i].map(function (url, index) {
            return '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" aria-label="Open review photo ' + (index + 1) + '"><img src="' + esc(url) + '" alt="Customer product photo ' + (index + 1) + '" loading="lazy"></a>';
          }).join('') + '</div>' : '') + '</article>';
      }).join('');
    }
    pager.hidden = total <= 10;
    pager.querySelector('[data-so-prev]').disabled = page === 0;
    pager.querySelector('[data-so-next]').disabled = (page + 1) * 10 >= total;
    pager.querySelector('[data-so-page-label]').textContent = 'Page ' + (page + 1) + ' of ' + Math.max(1,Math.ceil(total / 10));
  }
  async function load(panel, api, product) {
    // RPC computes all 5 buckets in SQL and respects approved-only RLS.
    var result = await api.rpc('shanmuga_review_rating_breakdown_v31', {p_product_id: product.id});
    if (result.error) throw new Error('Review breakdown unavailable. Apply the V31 SQL migration.');
    var distribution = {};
    (result.data || []).forEach(function (r) { distribution[Number(r.star_rating)] = Number(r.review_count) || 0; });
    var count = [1,2,3,4,5].reduce(function (sum, n) { return sum + (distribution[n] || 0); }, 0);
    var avg = count ? Math.round(([1,2,3,4,5].reduce(function (sum,n) { return sum + n * (distribution[n]||0); },0) / count) * 10) / 10 : 0;
    var totals = {rating:avg,reviews_count:count};
    updateSummary(panel,totals,distribution);
    var page = 0; var sort = 'newest';
    async function go(next) {
      page = next;
      try { await drawList(panel,api,Object.assign({},product,totals),page,sort); }
      catch (err) { console.warn('[Reviews] Cannot load review list', err); panel.querySelector('[data-so-review-list]').textContent = 'Reviews unavailable right now.'; }
    }
    panel.querySelector('[data-so-sort]').addEventListener('change',function (e) { sort=e.target.value; go(0); });
    panel.querySelector('[data-so-prev]').addEventListener('click',function () { if(page>0) go(page-1); });
    panel.querySelector('[data-so-next]').addEventListener('click',function () { if((page+1)*10<count) go(page+1); });
    await go(0);
  }
  function newUuid() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    if (typeof crypto.getRandomValues !== 'function') throw new Error('Secure photo upload needs a modern browser.');
    var bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    var hex = Array.from(bytes, function (x) { return x.toString(16).padStart(2,'0'); }).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  }
  async function optimize(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !file.size || file.size > MAX_SOURCE) throw new Error('Choose JPG, PNG or WebP photos under 8 MB each.');
    return new Promise(function (resolve,reject) {
      var objectUrl = URL.createObjectURL(file);
      var image = new Image();
      image.onload = function () {
        try {
          var scale = Math.min(1,1800 / Math.max(image.naturalWidth,image.naturalHeight));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1,Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1,Math.round(image.naturalHeight * scale));
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,canvas.width,canvas.height);
          ctx.drawImage(image,0,0,canvas.width,canvas.height);
          URL.revokeObjectURL(objectUrl);
          // Re-encoding strips original EXIF GPS/location metadata.
          canvas.toBlob(function (blob) {
            if (!blob || blob.size > MAX_UPLOAD) reject(new Error('Photo is too large even after optimization (3 MB max).'));
            else resolve(blob);
          },'image/jpeg',0.82);
        } catch (err) { URL.revokeObjectURL(objectUrl); reject(err); }
      };
      image.onerror = function () { URL.revokeObjectURL(objectUrl); reject(new Error('Could not open this photo.')); };
      image.src = objectUrl;
    });
  }
  function bindForm(panel,api,product,user) {
    var form = panel.querySelector('[data-so-review-form]');
    var auth = form.querySelector('[data-so-auth]');
    var submit = form.querySelector('[data-so-submit]');
    var status = form.querySelector('[data-so-message]');
    var input = form.querySelector('#so-review-photos');
    var preview = form.querySelector('[data-so-photo-preview]');
    var chosen = 0; var previewUrls = [];
    function clearPreviews() { previewUrls.forEach(URL.revokeObjectURL); previewUrls = []; preview.innerHTML = ''; }
    input.addEventListener('change', function () {
      clearPreviews(); var files = Array.from(input.files || []);
      if (files.length > MAX_PHOTOS || files.some(function (f) { return !/^image\/(png|jpeg|webp)$/.test(f.type) || !f.size || f.size > MAX_SOURCE; })) {
        input.value = ''; message(status,'Select up to 3 JPG/PNG/WebP photos, each under 8 MB.','error'); return;
      }
      previewUrls = files.map(function (file) { return URL.createObjectURL(file); });
      preview.innerHTML = previewUrls.map(function (url,index) { return '<img src="' + esc(url) + '" alt="Your selected review photo ' + (index + 1) + '">'; }).join('');
      message(status,'','');
    });
    if (!user) {
      auth.innerHTML = 'Please <a href="signin.html">Sign In</a> to submit a review.';
      submit.disabled = true; return;
    }
    auth.textContent = 'Signed in. Your review and photos will be published only after approval.';
    submit.disabled = false;
    form.querySelectorAll('[data-so-star]').forEach(function (button) {
      button.addEventListener('click',function () {
        chosen = Number(button.dataset.soStar);
        form.querySelectorAll('[data-so-star]').forEach(function (b) {
          var selected = Number(b.dataset.soStar) <= chosen;
          b.classList.toggle('is-selected',selected); b.setAttribute('aria-pressed',selected ? 'true':'false');
        });
      });
    });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var title = form.elements.title.value.trim(), comment = form.elements.comment.value.trim();
      if (chosen < 1 || chosen > 5) { message(status,'Select a star rating.','error'); return; }
      if (!title || title.length > 100 || comment.length < 10 || comment.length > 1500) { message(status,'Enter a title and a review of 10–1500 characters.','error'); return; }
      var files = Array.from(input.files || []);
      if (files.length > MAX_PHOTOS) { message(status,'Choose at most 3 photos.','error'); return; }
      submit.disabled = true;
      var uploaded = [];
      message(status,'Submitting review…','');
      try {
        var response = await api.auth.getUser();
        if (response.error || !response.data?.user) throw new Error('Sign in again to post your review.');
        var realUser = response.data.user;
        var reviewId = newUuid();
        for (var i = 0; i < files.length; i++) {
          message(status,'Optimizing and uploading photo ' + (i + 1) + ' of ' + files.length + '…','');
          var data = await optimize(files[i]);
          var path = realUser.id + '/' + reviewId + '/' + newUuid() + '.jpg';
          var result = await api.storage.from(BUCKET).upload(path,data,{contentType:'image/jpeg',upsert:false,cacheControl:'3600'});
          if (result.error) throw result.error;
          uploaded.push(path);
        }
        var name = String(realUser.user_metadata?.full_name || realUser.user_metadata?.name || 'Customer').trim().slice(0,80) || 'Customer';
        var created = await api.from('reviews').insert({
          id:reviewId, product_id:product.id, user_id:realUser.id,
          reviewer_name:name, rating:chosen,title:title,comment:comment,
          photo_paths:uploaded, approved:false
        });
        if (created.error) throw created.error;
        form.reset(); clearPreviews(); chosen = 0;
        form.querySelectorAll('[data-so-star]').forEach(function (b) { b.classList.remove('is-selected'); b.setAttribute('aria-pressed','false'); });
        message(status,'Review submitted for approval. Your photos will appear only after approval. நன்றி!','success');
      } catch (err) {
        if (uploaded.length) { try { await api.storage.from(BUCKET).remove(uploaded); } catch (_) {} }
        console.warn('[Reviews] Submission failed:', err);
        message(status,'Could not submit review: ' + (err.message || 'Please try again.'),'error');
      } finally { submit.disabled = false; }
    });
  }
  async function initialize(panel) {
    build(panel);
    try {
      if (!slug) throw new Error('Product is not selected.');
      var api = await getClient();
      var query = await api.from('products').select('id,rating,reviews_count').eq('slug',slug).maybeSingle();
      if (query.error) throw query.error;
      if (!query.data) throw new Error('This product is not available.');
      await load(panel,api,query.data);
      var userResult = await api.auth.getUser();
      bindForm(panel,api,query.data,userResult.data?.user || null);
    } catch (err) {
      console.warn('[Reviews] Unavailable',err);
      panel.querySelector('[data-so-total]').textContent = 'Reviews unavailable. Check database setup.';
      panel.querySelector('[data-so-review-list]').innerHTML = '<p class="so-reviews__empty">Unable to load customer reviews.</p>';
      panel.querySelector('[data-so-auth]').textContent = 'Review submission is not available right now.';
    }
  }
  function mount() {
    var panel = host.querySelector('[data-panel="r"]');
    if (!panel || initialized.has(panel)) return;
    initialized.add(panel); initialize(panel);
  }
  new MutationObserver(mount).observe(host,{childList:true,subtree:true});
  mount();
})();
