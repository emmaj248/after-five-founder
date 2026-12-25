// Blog editor at /admin. Talks to the Worker's /api/articles (and /api/login when password sign-in is on).
(function () {
  var $ = function (id) { return document.getElementById(id); };
  // "access": Cloudflare Access handles sign-in (email code), so there's no password form.
  var ACCESS = document.querySelector("main.admin").getAttribute("data-auth") === "access";
  var posts = [];
  var dirty = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function slugify(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso.length <= 10 ? iso + "T00:00:00Z" : /[TZ]/.test(iso) ? iso : iso.replace(" ", "T") + "Z");
    return isNaN(d) ? iso : d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }

  // Shared with the Worker (public/assets/md.js), so the preview matches the live post.
  var mdToHtml = function (md) { return window.AFMD.mdToHtml(md, { verified: $("f_verified").value ? fmtDate($("f_verified").value) : "" }); };

  function flash(text, ok) {
    var m = $("msg");
    m.textContent = text;
    m.className = "msg on " + (ok ? "ok" : "err");
    clearTimeout(flash.t);
    flash.t = setTimeout(function () { m.className = "msg"; }, 4000);
  }
  function api(path, opts) {
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "Something went wrong (" + r.status + ")." }; })
        .then(function (d) { d.httpStatus = r.status; return d; });
    }, function () {
      // With Access, an expired sign-in turns API calls into a redirect the browser blocks.
      return { ok: false, httpStatus: ACCESS ? 401 : 0, error: "Couldn’t reach the site. Check your connection and try again." };
    });
  }

  function showApp() {
    $("login").hidden = true;
    $("app").hidden = false;
    loadList();
  }
  function login() {
    api("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: $("pw").value }) })
      .then(function (d) {
        if (d.ok) return showApp();
        var e = $("loginErr");
        e.textContent = d.error || "Sign-in failed.";
        e.className = "msg on err";
      });
  }

  function loadList() {
    api("/api/articles").then(function (d) {
      posts = d.articles || [];
      // Drafts first: anything not live is waiting for your review before it can go out.
      posts.sort(function (a, b) { return (a.status === "published") - (b.status === "published"); });
      var live = posts.filter(function (a) { return a.status === "published"; }).length, waiting = posts.length - live;
      $("count").textContent = posts.length ? live + " live · " + waiting + (waiting === 1 ? " draft" : " drafts") + " waiting for review" : "";
      $("list").innerHTML = posts.map(function (a) {
        var when = a.status === "published"
          ? "Published " + fmtDate(a.published_at) + (a.approved_at ? " · approved " + fmtDate(a.approved_at) : "")
          : (a.unpublished_at ? "Taken off the blog " + fmtDate(a.unpublished_at) : "Draft") + " · edited " + fmtDate(a.updated_at);
        return '<div class="li"><div class="li-main"><button class="li-title" data-edit="' + a.id + '">' + esc(a.title) + "</button>" +
          '<div class="muted">' + esc(a.tag || "Journal") + " · " + when + "</div></div>" +
          '<div class="acts"><span class="st ' + a.status + '">' + (a.status === "published" ? "Live" : "Needs review") + "</span>" +
          (a.status === "published" ? '<a class="link" href="/blog/' + encodeURIComponent(a.slug) + '" target="_blank" rel="noopener">View</a>' : "") +
          '<button class="link" data-edit="' + a.id + '">' + (a.status === "published" ? "Edit" : "Review") + "</button></div></div>";
      }).join("") || '<p class="muted empty-list">No posts yet. Click “New post” to write your first one.</p>';
    });
  }

  function fill(a) {
    $("f_id").value = a.id || "";
    $("f_title").value = a.title || "";
    $("f_slug").value = a.slug || "";
    $("f_tag").value = a.tag || "Journal";
    $("f_excerpt").value = a.excerpt || "";
    $("f_body").value = a.body_md || "";
    $("f_kind").value = a.kind || "";
    $("f_verified").value = a.verified_at || "";
    $("f_cover").value = a.cover_url || "";
    showCover();
    setStatus(a.status || "");
    renderPreview();
    dirty = false;
  }
  function setStatus(status) {
    // status: "" (new), "draft" or "published"
    var live = status === "published";
    $("ed-state").textContent = !status ? "New post" : live ? "Live on the blog" : "Draft (not on the blog)";
    $("ed-state").className = "st " + (live ? "published" : "draft");
    $("btnPublish").textContent = live ? "Update post" : "Approve & publish";
    $("btnDraft").textContent = live ? "Unpublish" : "Save draft";
    $("btnDelete").hidden = !$("f_id").value;
    var view = $("btnView");
    view.hidden = !live;
    view.href = "/blog/" + encodeURIComponent($("f_slug").value || "");
  }
  function openEditor(a) {
    fill(a);
    $("dash").hidden = true;
    $("editor").hidden = false;
    window.scrollTo(0, 0);
    $("f_title").focus();
  }
  function closeEditor() {
    if (dirty && !confirm("You have unsaved changes. Leave without saving?")) return;
    dirty = false;
    $("editor").hidden = true;
    $("dash").hidden = false;
    loadList();
  }
  function edit(id) {
    api("/api/articles/" + id).then(function (d) { if (d.article) openEditor(d.article); else flash(d.error || "Couldn’t open that post.", false); });
  }

  function save(status) {
    var id = $("f_id").value;
    var body = {
      title: $("f_title").value, slug: $("f_slug").value, tag: $("f_tag").value,
      excerpt: $("f_excerpt").value, body_md: $("f_body").value, status: status,
      kind: $("f_kind").value, verified_at: $("f_verified").value, cover_url: $("f_cover").value
    };
    if (!body.title.trim()) { flash("Add a title first.", false); $("f_title").focus(); return; }
    api("/api/articles" + (id ? "/" + id : ""), { method: id ? "PUT" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (d) {
        if (d.httpStatus === 401) { flash(ACCESS ? "Your sign-in has expired. Copy your post somewhere safe, then reload the page to get a new email code." : "You’ve been signed out. Sign in again, then save.", false); return; }
        if (!d.ok) { flash(d.error || "Save failed.", false); return; }
        $("f_id").value = d.id;
        $("f_slug").value = d.slug;
        dirty = false;
        setStatus(d.status);
        if (d.warn) { flash(d.warn, false); return; }
        flash(d.status === "published" ? "Saved. It’s live on the blog." : "Saved as a draft. It’s not on the blog.", true);
      });
  }
  function del() {
    var id = $("f_id").value;
    if (!id || !confirm("Delete this post for good? This can’t be undone.")) return;
    api("/api/articles/" + id, { method: "DELETE" }).then(function (d) {
      if (!d.ok) { flash(d.error || "Delete failed.", false); return; }
      dirty = false;
      flash("Post deleted.", true);
      closeEditor();
    });
  }
  function renderPreview() {
    $("prev").innerHTML = mdToHtml($("f_body").value) || '<p class="muted">Your post will appear here as you type.</p>';
    $("slugHint").textContent = "afterfivefounder.com/blog/" + (slugify($("f_slug").value) || slugify($("f_title").value) || "…");
  }

  // Photos. Each one is shrunk in the browser (longest side 2000px, JPEG at 82%) before it uploads,
  // so a 6 MB phone photo goes up as roughly 300-600 KB. Re-drawing it also drops the camera's
  // hidden details, such as where the photo was taken. It's stored in Cloudflare R2 and served from /photos/.
  var MAX_SIDE = 2000, QUALITY = 0.82;
  var photoTarget = "body";

  function showCover() {
    var u = $("f_cover").value.trim(), t = $("coverThumb");
    if (/^\/[^\/]/.test(u)) { t.src = u; t.hidden = false; } else { t.hidden = true; t.removeAttribute("src"); }
  }
  function decode(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () { return createImageBitmap(file); }).catch(function () { return viaImg(file); });
    }
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { URL.revokeObjectURL(url); fail(new Error("decode")); };
      im.src = url;
    });
  }
  function shrink(file) {
    return decode(file).then(function (src) {
      var w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
      var k = Math.min(1, MAX_SIDE / Math.max(w, h));
      var c = document.createElement("canvas");
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      var g = c.getContext("2d");
      g.fillStyle = "#fff"; // transparent PNGs get a white background rather than black
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = "high";
      g.drawImage(src, 0, 0, c.width, c.height);
      if (src.close) src.close();
      return new Promise(function (ok, fail) {
        c.toBlob(function (b) { b ? ok(b) : fail(new Error("encode")); }, "image/jpeg", QUALITY);
      });
    });
  }
  function uploadPhoto(file) {
    if (!file) return;
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) { flash("That file isn’t a photo. Use a JPEG, PNG or WebP.", false); return; }
    var btns = [$("btnPhoto"), $("btnCover")];
    btns.forEach(function (b) { b.disabled = true; });
    flash("Uploading your photo…", true);
    var name = file.name.replace(/\.[^.]+$/, "");
    shrink(file).then(function (blob) {
      return api("/api/articles/photos?name=" + encodeURIComponent(name), { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob });
    }, function () {
      return { ok: false, error: "This browser can’t open that photo. If it’s from an iPhone (HEIC), export it as a JPEG first, or upload it from Safari." };
    }).then(function (d) {
      if (d.httpStatus === 401) { flash(ACCESS ? "Your sign-in has expired. Reload the page to get a new email code, then try again." : "You’ve been signed out. Sign in again, then upload.", false); return; }
      if (!d.ok) { flash(d.error || "Upload failed.", false); return; }
      if (photoTarget === "cover") {
        $("f_cover").value = d.url;
        showCover();
        flash("Cover photo added. Save the post to keep it.", true);
      } else {
        insertPhoto(d.url);
        flash("Photo added. Replace the highlighted words with what the photo shows, for people using screen readers.", true);
      }
      dirty = true;
      renderPreview();
    }).then(function () { btns.forEach(function (b) { b.disabled = false; }); });
  }
  // Put ![describe this photo](url) on its own line at the cursor and select the description to type over.
  function insertPhoto(url) {
    var ta = $("f_body"), v = ta.value, at = ta.selectionEnd || v.length; // no cursor yet: add it at the end
    var nl = v.indexOf("\n", at);
    if (at > 0 && v[at - 1] !== "\n") at = nl === -1 ? v.length : nl; // after the current paragraph line
    var alt = "Describe what the photo shows";
    var before = v.slice(0, at), after = v.slice(at);
    var pre = !before ? "" : /\n\n$/.test(before) ? "" : /\n$/.test(before) ? "\n" : "\n\n";
    var post = !after ? "\n" : /^\n\n/.test(after) ? "" : /^\n/.test(after) ? "\n" : "\n\n";
    var line = "![" + alt + "](" + url + ")";
    ta.value = before + pre + line + post + after;
    var start = before.length + pre.length + 2;
    ta.focus();
    ta.setSelectionRange(start, start + alt.length);
  }
  $("btnPhoto").addEventListener("click", function () { photoTarget = "body"; $("photoFile").click(); });
  $("btnCover").addEventListener("click", function () { photoTarget = "cover"; $("photoFile").click(); });
  $("photoFile").addEventListener("change", function () { var f = this.files[0]; this.value = ""; uploadPhoto(f); });
  $("f_cover").addEventListener("change", showCover);

  // wire up
  if (!ACCESS) {
    $("pw").addEventListener("keydown", function (e) { if (e.key === "Enter") login(); });
    $("btnLogin").addEventListener("click", login);
  }
  $("btnNew").addEventListener("click", function () { openEditor({ tag: "Journal" }); });
  $("btnBack").addEventListener("click", closeEditor);
  // Publishing is the approval step: confirm before a post goes live for the first time.
  $("btnPublish").addEventListener("click", function () {
    var live = $("ed-state").className.indexOf("published") > -1;
    if (!live && !confirm("Approve and publish this post? It goes live on the blog, the homepage and the RSS feed straight away.")) return;
    save("published");
  });
  $("btnDraft").addEventListener("click", function () { save("draft"); });
  $("btnDelete").addEventListener("click", del);
  $("btnLogout").addEventListener("click", function () {
    if (ACCESS) { location.href = "/cdn-cgi/access/logout"; return; }
    fetch("/api/logout").then(function () { location.reload(); });
  });
  $("list").addEventListener("click", function (e) { var b = e.target.closest("[data-edit]"); if (b) edit(b.getAttribute("data-edit")); });
  ["f_title", "f_slug", "f_tag", "f_excerpt", "f_body", "f_kind", "f_verified", "f_cover"].forEach(function (id) {
    $(id).addEventListener("input", function () { dirty = true; renderPreview(); });
  });
  window.addEventListener("beforeunload", function (e) { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  // Skip the sign-in screen if the session cookie is still valid.
  fetch("/api/articles").then(function (r) { if (r.ok) showApp(); });
})();
