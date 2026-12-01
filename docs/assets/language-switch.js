const languageSwitch = document.querySelector('.language-switch');
if (languageSwitch) {
  const alternate = new URL(languageSwitch.href);
  const carryAnchor = () => {
    alternate.hash = location.hash;
    languageSwitch.href = alternate.href;
  };
  languageSwitch.addEventListener('pointerdown', carryAnchor);
  languageSwitch.addEventListener('click', carryAnchor);
}
