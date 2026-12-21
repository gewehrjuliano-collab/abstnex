document.addEventListener("error", event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  if (image.dataset.backup) {
    image.src = image.dataset.backup;
    delete image.dataset.backup;
  } else {
    image.parentElement.hidden = true;
  }
}, true);

