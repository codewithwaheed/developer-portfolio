/** Without JavaScript the OS cannot run: hide it and let the server-rendered page scroll. */
export function NoScriptShell() {
  return (
    <noscript>
      <style>
        {'.agentos-root{display:none}html,body{overflow:auto!important;height:auto!important}'}
      </style>
    </noscript>
  );
}
