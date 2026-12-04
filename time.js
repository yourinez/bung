(() => {
  const scene = document.querySelector('.day-clock');
  const timeline = scene.querySelector('.day-timeline');
  const rows = [...timeline.children];
  const summary = scene.querySelector('.time-reading');
  const clamp = value => Math.max(0, Math.min(1, value));
  function render() {
    const viewport = scene.firstElementChild.clientHeight;
    const elapsed = -scene.getBoundingClientRect().top / viewport;
    let lineLength = 0;
    rows.forEach((row,index) => {
      const visible = clamp((elapsed-.04-index*.145)/.11);
      row.style.opacity = visible;
      lineLength += row.offsetHeight*visible;
    });
    timeline.style.setProperty('--line-length',lineLength+'px');
    timeline.style.opacity = 1-clamp((elapsed-.67)/.14);
    summary.style.opacity = clamp((elapsed-.81)/.16);
  }
  window.addEventListener('scroll',render,{passive:true});
  window.addEventListener('resize',render);
  document.fonts.ready.then(render);
  render();
})();
