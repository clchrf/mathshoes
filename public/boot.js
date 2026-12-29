// The first screen, before the site's own code has arrived (see index.html,
// public/boot.css and src/app/boot.test.tsx). Plain old JavaScript on purpose:
// it must also run on browsers too old for the site, to say so.
//
// - A browser that cannot run the site (no JavaScript modules): say so at once,
//   so nobody waits for nothing.
// - Still here after a while (a slow network): say that it is the network and
//   to wait a little. Nothing moves or blinks.
// The site replaces this whole screen as soon as it starts.
(function () {
  var SLOW_MS = 8000;

  function show(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = false;
  }
  function hide(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  var script = document.createElement('script');
  if (!('noModule' in script)) {
    hide('boot-wait');
    show('boot-old');
    return;
  }
  window.setTimeout(function () {
    // the site has started: this screen is gone
    if (!document.getElementById('boot')) return;
    show('boot-slow');
  }, SLOW_MS);
})();
