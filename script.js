// ========== WEBP → PNG CONVERTER ==========

const webpInput = document.getElementById("webpInput");
const dropArea = document.getElementById("dropArea");
const convertedList = document.getElementById("convertedList");
const convertStatus = document.getElementById("convertStatus");
const downloadAllConvertedBtn = document.getElementById("downloadAllConvertedBtn");
const downloadZipBtn = document.getElementById("downloadZipBtn");

// store all converted PNGs for "download all" and ZIP
let convertedFiles = [];

// Prevent default drag behaviors
["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
  dropArea.addEventListener(eventName, (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
});

// Highlight drop area on dragenter / dragover
["dragenter", "dragover"].forEach((eventName) => {
  dropArea.addEventListener(eventName, () => {
    dropArea.classList.add("dragover");
  });
});

// Remove highlight on dragleave / drop
["dragleave", "drop"].forEach((eventName) => {
  dropArea.addEventListener(eventName, () => {
    dropArea.classList.remove("dragover");
  });
});

// Handle dropped files
dropArea.addEventListener("drop", (e) => {
  const files = [...(e.dataTransfer.files || [])];
  handleWebpFiles(files);
});

// Handle file picker
webpInput.addEventListener("change", (e) => {
  const files = [...e.target.files];
  handleWebpFiles(files);
});

function handleWebpFiles(files) {
  const webpFiles = files.filter((f) =>
    f.type === "image/webp" || f.name.toLowerCase().endsWith(".webp")
  );

  if (!webpFiles.length) {
    convertStatus.textContent = "No .webp files detected.";
    convertStatus.className = "status error";
    return;
  }

  // reset previous converted list
  convertedFiles = [];
  convertedList.innerHTML = "";
  downloadAllConvertedBtn.disabled = true;
  downloadZipBtn.disabled = true;

  convertStatus.textContent = `Converting ${webpFiles.length} file(s)...`;
  convertStatus.className = "status";

  webpFiles.forEach((file) => convertWebpToPng(file));
}

function convertWebpToPng(file) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            console.error("Failed to create PNG blob");
            return;
          }
          const pngUrl = URL.createObjectURL(blob);
          appendConvertedItem(file, pngUrl, blob);
        },
        "image/png",
        1.0
      );
    };
    img.onerror = () => {
      console.error("Error loading image from file reader");
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function appendConvertedItem(originalFile, pngUrl, blob) {
  const item = document.createElement("div");
  item.className = "item";

  const thumb = document.createElement("div");
  thumb.className = "item-thumb";
  const img = document.createElement("img");
  img.src = pngUrl;
  thumb.appendChild(img);

  const body = document.createElement("div");
  body.className = "item-body";

  const title = document.createElement("div");
  title.className = "item-title";
  const pngName = originalFile.name.replace(/\.webp$/i, "") + ".png";
  title.textContent = pngName;

  const meta = document.createElement("div");
  meta.className = "item-meta";
  meta.textContent = `From: ${originalFile.name} — PNG size: ${formatBytes(
    blob.size
  )}`;

  body.appendChild(title);
  body.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const dlLink = document.createElement("a");
  dlLink.href = pngUrl;
  dlLink.download = pngName;
  dlLink.textContent = "Download PNG";
  dlLink.className = "download-link";

  actions.appendChild(dlLink);

  item.appendChild(thumb);
  item.appendChild(body);
  item.appendChild(actions);

  convertedList.appendChild(item);

  // keep record for "download all" & ZIP
  convertedFiles.push({ url: pngUrl, filename: pngName, blob });

  const hasFiles = convertedFiles.length > 0;
  downloadAllConvertedBtn.disabled = !hasFiles;
  downloadZipBtn.disabled = !hasFiles;

  convertStatus.textContent = "Conversion completed.";
  convertStatus.className = "status success";
}

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return (bytes / Math.pow(k, i)).toFixed(1) + " " + sizes[i];
}

// Download all converted PNGs individually
downloadAllConvertedBtn.addEventListener("click", () => {
  if (!convertedFiles.length) return;

  convertedFiles.forEach((file, index) => {
    setTimeout(() => {
      const a = document.createElement("a");
      a.href = file.url;
      a.download = file.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }, index * 200); // small delay to avoid blocking
  });
});

// Download all converted PNGs as a ZIP file
downloadZipBtn.addEventListener("click", async () => {
  if (!convertedFiles.length) return;
  if (typeof JSZip === "undefined") {
    alert("JSZip is not loaded.");
    return;
  }

  downloadZipBtn.disabled = true;
  const originalText = downloadZipBtn.textContent;
  downloadZipBtn.textContent = "Preparing ZIP...";

  try {
    const zip = new JSZip();

    convertedFiles.forEach((file) => {
      zip.file(file.filename, file.blob);
    });

    const zipBlob = await zip.generateAsync({ type: "blob" });
    const zipUrl = URL.createObjectURL(zipBlob);

    const a = document.createElement("a");
    a.href = zipUrl;
    a.download = "converted_images.zip";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(() => URL.revokeObjectURL(zipUrl), 5000);
  } catch (err) {
    console.error(err);
    alert("Failed to create ZIP file.");
  } finally {
    downloadZipBtn.disabled = false;
    downloadZipBtn.textContent = originalText;
  }
});

// ========== "FATKUN-LIKE" WEBSITE IMAGE DOWNLOADER ==========

const siteForm = document.getElementById("siteForm");
const siteUrlInput = document.getElementById("siteUrl");
const siteStatus = document.getElementById("siteStatus");
const siteImageList = document.getElementById("siteImageList");
const downloadAllBtn = document.getElementById("downloadAllBtn");

let currentImageAnchors = [];

// Handle form submit
siteForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = siteUrlInput.value.trim();
  if (!url) return;

  siteStatus.textContent = "Fetching HTML and searching for images...";
  siteStatus.className = "status";
  siteImageList.innerHTML = "";
  downloadAllBtn.disabled = true;
  currentImageAnchors = [];

  try {
    const normalizedUrl = normalizeUrl(url);
    const response = await fetch(normalizedUrl, { mode: "cors" });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const htmlText = await response.text();
    const doc = new DOMParser().parseFromString(htmlText, "text/html");

    const imgSources = collectImageUrls(doc, normalizedUrl);

    if (!imgSources.length) {
      siteStatus.textContent =
        "No image URLs found on this page (or the site uses methods we cannot see from here).";
      siteStatus.className = "status error";
      return;
    }

    siteStatus.textContent = `Found ${imgSources.length} image(s). (including WebP if present)`;
    siteStatus.className = "status success";

    imgSources.forEach((src, index) => {
      const item = document.createElement("div");
      item.className = "item";

      const thumb = document.createElement("div");
      thumb.className = "item-thumb";
      const img = document.createElement("img");
      img.src = src;
      img.loading = "lazy";
      thumb.appendChild(img);

      const body = document.createElement("div");
      body.className = "item-body";

      const title = document.createElement("div");
      title.className = "item-title";
      title.textContent = src;
      const meta = document.createElement("div");
      meta.className = "item-meta";
      meta.textContent = `Image #${index + 1}`;

      body.appendChild(title);
      body.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "item-actions";

      const dl = document.createElement("a");
      dl.href = src;
      dl.download = guessFilenameFromUrl(src); // keeps .webp, .png, .jpg, etc.
      dl.textContent = "Download";
      dl.className = "download-link";

      actions.appendChild(dl);

      item.appendChild(thumb);
      item.appendChild(body);
      item.appendChild(actions);

      siteImageList.appendChild(item);

      currentImageAnchors.push(dl);
    });

    downloadAllBtn.disabled = currentImageAnchors.length === 0;
  } catch (err) {
    console.error(err);
    siteStatus.textContent =
      "Failed to fetch page or parse images. The site may block cross-origin requests (CORS).";
    siteStatus.className = "status error";
  }
});

// Collect as many image URLs as we can (Fatkun-style)
function collectImageUrls(doc, baseUrl) {
  const urls = new Set();

  const add = (raw) => {
    if (!raw) return;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("data:")) return;

    try {
      const absoluteUrl = new URL(trimmed, baseUrl).href;
      // Only keep things that look like image files or image endpoints
      if (looksLikeImageUrl(absoluteUrl)) {
        urls.add(absoluteUrl);
      }
    } catch (err) {
      console.warn("Invalid image URL:", raw);
    }
  };

  // 1) <img> tags: src, data-* attributes, srcset
  doc.querySelectorAll("img").forEach((img) => {
    const candidates = [
      img.getAttribute("src"),
      img.getAttribute("data-src"),
      img.getAttribute("data-lazy-src"),
      img.getAttribute("data-original"),
      img.getAttribute("data-url"),
      img.getAttribute("data-image"),
    ];
    candidates.forEach(add);

    const srcset =
      img.getAttribute("srcset") || img.getAttribute("data-srcset") || "";
    if (srcset) {
      srcset.split(",").forEach((part) => {
        const urlPart = part.trim().split(" ")[0];
        add(urlPart);
      });
    }
  });

  // 2) <source> tags (usually inside <picture>, often WebP)
  doc.querySelectorAll("source").forEach((source) => {
    const srcset = source.getAttribute("srcset") || "";
    if (!srcset) return;
    srcset.split(",").forEach((part) => {
      const urlPart = part.trim().split(" ")[0];
      add(urlPart);
    });
  });

  // 3) <a href="..."> links that point directly to image files
  doc.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href");
    if (href) add(href);
  });

  // 4) Inline styles with background-image / background: url(...)
  doc.querySelectorAll("[style]").forEach((el) => {
    const style = el.getAttribute("style") || "";
    const regex = /background(?:-image)?\s*:\s*url\((['"]?)(.*?)\1\)/gi;
    let match;
    while ((match = regex.exec(style)) !== null) {
      const urlInside = match[2];
      add(urlInside);
    }
  });

  // 5) Meta tags: og:image, twitter:image
  doc
    .querySelectorAll(
      'meta[property="og:image"],meta[property="twitter:image"],meta[name="og:image"],meta[name="twitter:image"]'
    )
    .forEach((meta) => {
      const c = meta.getAttribute("content");
      add(c);
    });

  // 6) link rel="image_src" / icons
  doc
    .querySelectorAll(
      'link[rel="image_src"], link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
    )
    .forEach((link) => {
      add(link.getAttribute("href"));
    });

  return Array.from(urls);
}

// Decide if URL looks like an image
function looksLikeImageUrl(url) {
  // classic image extensions
  const imageExtPattern =
    /\.(jpe?g|png|gif|webp|bmp|svg|ico|avif|apng)(\?.*)?(#.*)?$/i;

  if (imageExtPattern.test(url)) return true;

  // some APIs serve images without classic extension; try to detect common patterns
  const lower = url.toLowerCase();
  if (
    lower.includes("format=png") ||
    lower.includes("format=jpeg") ||
    lower.includes("format=jpg") ||
    lower.includes("format=webp") ||
    lower.includes("image?") ||
    lower.includes("/image/") ||
    lower.includes("/images/")
  ) {
    return true;
  }

  return false;
}

// Normalize URLs: add https:// if missing
function normalizeUrl(url) {
  if (!/^https?:\/\//i.test(url)) {
    return "https://" + url;
  }
  return url;
}

// Guess filename from URL path
function guessFilenameFromUrl(url) {
  try {
    const { pathname } = new URL(url);
    const base = pathname.split("/").filter(Boolean).pop() || "image";
    return base;
  } catch {
    return "image";
  }
}

// "Download All Images" – will trigger a click for each image
downloadAllBtn.addEventListener("click", () => {
  if (!currentImageAnchors.length) return;

  currentImageAnchors.forEach((anchor, index) => {
    setTimeout(() => {
      anchor.click();
    }, index * 200); // small delay between downloads
  });
});
