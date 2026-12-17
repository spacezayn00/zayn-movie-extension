(function () {
  "use strict";

  // Zayn Public Domain Movies
  // Catalog source: Internet Archive's Prelinger collection.
  // Playback is offered only when item metadata explicitly declares
  // a public-domain or Creative Commons license.

  const API = "https://archive.org/advancedsearch.php";
  const META = "https://archive.org/metadata/";
  const DETAILS = "https://archive.org/details/";

  function safeText(value) {
    if (Array.isArray(value)) return value.join(" ");
    return value == null ? "" : String(value);
  }

  function toItem(doc) {
    const id = safeText(doc.identifier);
    const title = safeText(doc.title) || id;
    const year = parseInt(safeText(doc.year), 10);
    const description = safeText(doc.description);

    return new MultimediaItem({
      title: title,
      url: "ia:" + id,
      posterUrl: "https://archive.org/services/img/" + encodeURIComponent(id),
      type: "movie",
      year: Number.isFinite(year) ? year : undefined,
      description: description.slice(0, 1200),
      playbackPolicy: "none"
    });
  }

  async function searchArchive(term, page) {
    const q = term
      ? 'collection:prelinger AND mediatype:movies AND title:(' + term + ')'
      : 'collection:prelinger AND mediatype:movies';

    const params = [
      "q=" + encodeURIComponent(q),
      "fl%5B%5D=identifier",
      "fl%5B%5D=title",
      "fl%5B%5D=year",
      "fl%5B%5D=description",
      "rows=30",
      "page=" + Math.max(1, Number(page) || 1),
      "output=json"
    ].join("&");

    const response = await fetch(API + "?" + params);
    if (!response.ok) throw new Error("Internet Archive returned HTTP " + response.status);
    const body = await response.json();
    const docs = body && body.response && body.response.docs ? body.response.docs : [];
    return docs.map(toItem);
  }

  async function getHome(cb) {
    try {
      const items = await searchArchive("", 1);
      cb({
        success: true,
        data: {
          "Prelinger Public-Domain Film Collection": items
        }
      });
    } catch (error) {
      cb({ success: false, errorCode: "NETWORK_ERROR", message: String(error) });
    }
  }

  async function search(query, pageOrCallback, maybeCallback) {
    // Supports both documented callback shapes: search(query, cb)
    // and search(query, page, cb).
    const page = typeof pageOrCallback === "number" ? pageOrCallback : 1;
    const cb = typeof pageOrCallback === "function" ? pageOrCallback : maybeCallback;
    try {
      const items = await searchArchive(String(query || "").trim(), page);
      if (typeof cb === "function") cb({ success: true, data: items });
    } catch (error) {
      if (typeof cb === "function") cb({ success: false, errorCode: "NETWORK_ERROR", message: String(error) });
    }
  }

  async function load(url, cb) {
    try {
      const id = String(url || "").replace(/^ia:/, "").trim();
      if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) {
        throw new Error("Invalid Internet Archive identifier.");
      }

      const response = await fetch(META + encodeURIComponent(id));
      if (!response.ok) throw new Error("Metadata request failed: HTTP " + response.status);
      const body = await response.json();
      const md = body.metadata || {};
      const title = safeText(md.title) || id;
      const year = parseInt(safeText(md.year), 10);
      const description = safeText(md.description);
      const files = Array.isArray(body.files) ? body.files : [];

      const detail = new MultimediaItem({
        title: title,
        url: "ia:" + id,
        posterUrl: "https://archive.org/services/img/" + encodeURIComponent(id),
        type: "movie",
        year: Number.isFinite(year) ? year : undefined,
        description: description.slice(0, 4000),
        playbackPolicy: "none"
      });

      cb({ success: true, data: detail });
    } catch (error) {
      cb({ success: false, errorCode: "LOAD_ERROR", message: String(error) });
    }
  }

  async function loadStreams(url, cb) {
    try {
      const id = String(url || "").replace(/^ia:/, "").trim();
      if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) {
        throw new Error("Invalid Internet Archive identifier.");
      }

      // Re-fetch metadata so the rights decision does not rely on stale state.
      const response = await fetch(META + encodeURIComponent(id));
      if (!response.ok) throw new Error("Metadata request failed: HTTP " + response.status);
      const body = await response.json();
      const md = body.metadata || {};
      const rights = (safeText(md.licenseurl) + " " + safeText(md.rights)).toLowerCase();

      const clearlyAllowed =
        rights.includes("creativecommons.org/publicdomain") ||
        rights.includes("creativecommons.org/licenses/by/") ||
        rights.includes("creativecommons.org/licenses/by-sa/") ||
        rights.includes("creativecommons.org/zero/1.0") ||
        rights.includes("public domain");

      if (!clearlyAllowed) {
        cb({
          success: true,
          data: [],
          message: "No playable link: this item does not explicitly declare a public-domain or compatible Creative Commons license."
        });
        return;
      }

      const files = Array.isArray(body.files) ? body.files : [];
      const video = files.find(f =>
        typeof f.name === "string" &&
        /\.(mp4|webm|ogv)$/i.test(f.name) &&
        !/thumb|sample|preview/i.test(f.name)
      );

      if (!video) {
        cb({ success: true, data: [] });
        return;
      }

      const streamUrl = "https://archive.org/download/" +
        encodeURIComponent(id) + "/" +
        video.name.split("/").map(encodeURIComponent).join("/");

      cb({
        success: true,
        data: [
          new StreamResult({
            url: streamUrl,
            source: "Internet Archive",
            quality: "Original"
          })
        ]
      });
    } catch (error) {
      cb({ success: false, errorCode: "STREAM_ERROR", message: String(error) });
    }
  }

  globalThis.getHome = getHome;
  globalThis.search = search;
  globalThis.load = load;
  globalThis.loadStreams = loadStreams;
})();