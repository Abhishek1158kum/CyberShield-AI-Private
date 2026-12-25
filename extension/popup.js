const label = document.querySelector("strong"),
  button = document.querySelector("button");
chrome.tabs
  .query({ active: true, currentWindow: true })
  .then(([tab]) => {
    const url = new URL(tab.url);
    if (!["http:", "https:"].includes(url.protocol)) throw Error();
    label.textContent = url.origin;
    const notes = [];
    if (url.protocol === "http:") notes.push("Unencrypted HTTP");
    if (url.username || url.password) notes.push("Embedded user information");
    if (url.hostname.includes("xn--")) notes.push("Internationalized domain");
    if (url.hostname.split(".").length > 4) notes.push("Deeply nested address");
    document.querySelector("#signals").textContent = notes.length
      ? "Local checks / " + notes.join(" / ")
      : "No basic address flags. Safety is unknown.";
    const copy = document.querySelector("#copy");
    copy.disabled = false;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url.origin);
        copy.textContent = "Origin copied";
      } catch {
        copy.textContent = "Select the address above to copy";
      }
    };
    button.disabled = false;
    button.onclick = () =>
      chrome.tabs.create({
        url: "http://127.0.0.1:5180/#review=" + encodeURIComponent(url.origin),
      });
  })
  .catch(() => (label.textContent = "Open a regular website first."));
