(function (globalScope) {
  'use strict';

  // Scrollbars are hidden in MyTasks, so a list that continues past its edge fades out there instead. This marks
  // each scrolling region with has-more-above / has-more-below; companion.css draws the fade from those classes.
  // Regions that paint their own background (the staff sidebar, the project picker dropdown, the calendar agenda)
  // are left out: a fade there would show whatever is behind them. The My Week "working on" banner has its own.
  const SELECTOR = [
    '.view', '#view-my-week', '#my-task-list', '#my-projects-list',
    '.staff-overview', '.staff-section-tasks', '.staff-readonly-sidebar-list', '.staff-readonly-group-list',
    '.detail-body', '.project-detail-body', '.comment-list-scroll', '.project-group-body',
    '.dialog-body', '.dialog-checklist', '.action-item-assignee-results',
    '.staff-project-popup-body', '.staff-project-popup-form', '.my-week-grid-scroll',
    '.project-notes-sidebar-list', '.palette-list',
  ].join(', ');

  const EDGE_TOLERANCE = 2; // px: a fractional pixel of overflow is not "more to scroll"
  const observed = new WeakSet();
  let queued = false;
  let resizeObserver = null;

  function update(element) {
    const hidden = element.scrollHeight - element.clientHeight;
    const scrollable = hidden > EDGE_TOLERANCE;
    element.classList.toggle('has-more-above', scrollable && element.scrollTop > EDGE_TOLERANCE);
    element.classList.toggle('has-more-below', scrollable && hidden - element.scrollTop > EDGE_TOLERANCE);
  }

  function refreshAll() {
    queued = false;
    document.querySelectorAll(SELECTOR).forEach((element) => {
      if (resizeObserver && !observed.has(element)) {
        observed.add(element);
        resizeObserver.observe(element);
      }
      update(element);
    });
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(refreshAll);
  }

  function init() {
    if (document.documentElement.dataset.studiosyncScrollFade === 'true') return;
    document.documentElement.dataset.studiosyncScrollFade = 'true';

    // scroll events do not bubble, but they can be caught on the way down.
    document.addEventListener('scroll', (event) => {
      const target = event.target;
      if (target instanceof Element && target.matches(SELECTOR)) update(target);
    }, { capture: true, passive: true });

    // Lists are redrawn, dialogs open and rows are added: re-measure whenever the page changes shape.
    new MutationObserver(schedule).observe(document.body, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'],
    });
    if (typeof ResizeObserver === 'function') resizeObserver = new ResizeObserver(schedule);
    window.addEventListener('resize', schedule);
    // Things that grow or shrink with a CSS transition change a list's size without touching the DOM.
    document.addEventListener('transitionend', schedule, { capture: true, passive: true });
    document.addEventListener('animationend', schedule, { capture: true, passive: true });
    schedule();
  }

  globalScope.StudioSyncScrollFade = { init };
  init();
})(window);
