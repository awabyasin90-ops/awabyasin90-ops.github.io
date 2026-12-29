// The tracking ID is public in a static site; dashboard access remains tied to
// the owner's Microsoft Clarity account. Keep analytics off local previews.
if (location.hostname === 'awabyasin90-ops.github.io') {
  (function (window, document, name, tag, projectId, script, firstScript) {
    window[name] = window[name] || function () {
      (window[name].q = window[name].q || []).push(arguments);
    };
    script = document.createElement(tag);
    script.async = true;
    script.src = 'https://www.clarity.ms/tag/' + projectId;
    firstScript = document.getElementsByTagName(tag)[0];
    firstScript.parentNode.insertBefore(script, firstScript);
  })(window, document, 'clarity', 'script', '100qwlhvsw1');
}
