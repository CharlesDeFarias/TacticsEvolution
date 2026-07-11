import 'components/Modal/UnitInfo.scss';

import Modal from 'components/Modal.js';
import unitContent from 'tactics/unitContent.js';

export default class UnitInfo extends Modal {
  constructor(options = {}) {
    // A title at construction gives the modal a header (with the close
    // button) and makes the `title` setter usable in showUnit().
    options.title = 'Unit guide';
    options.autoShow = false;
    // Keep the modal reusable: cancel hides it instead of destroying it.
    options.hideOnCancel = true;
    options.content = '<DIV class="unitInfoContent"></DIV>';

    super(options);

    this.root.classList.add('unitInfo');
  }

  showUnit(unit) {
    const esc = s => { const d = document.createElement('i'); d.textContent = s; return d.innerHTML; };
    const content = unitContent.get(unit.type);
    const hp = unit.health + unit.mHealth;
    // Pseudo-units (e.g. the turn-indicator Trophy) lack combat stats;
    // omit the stats row entirely rather than render NaN values.
    const hasStats = Number.isFinite(unit.power) && Number.isFinite(unit.armor) && Number.isFinite(unit.blocking);
    const stats = hasStats ? `
      <DIV class="stats">
        HP ${hp}/${unit.health} &nbsp; Power ${unit.power + unit.mPower} &nbsp;
        Armor ${unit.armor + unit.mArmor} &nbsp; Block ${unit.blocking + unit.mBlocking}%
        ${unit.directional === false ? ' (all sides)' : ' (front)'}
      </DIV>` : '';
    const body = content ? `
      <DIV class="archetype">${esc(content.archetype)}</DIV>
      <P class="lore">${esc(content.lore)}</P>
      <DIV class="label">How it works</DIV>
      <P>${esc(content.mechanics)}</P>
      <DIV class="label">Tips</DIV>
      <UL>${content.tips.map(t => `<LI>${esc(t)}</LI>`).join('')}</UL>
      <DIV class="label">Watch out for</DIV>
      <UL>${content.counters.map(c => `<LI>${esc(c)}</LI>`).join('')}</UL>
    ` : '<P class="noContent">No guide written for this unit yet.</P>';

    this.title = esc(unit.type.replace(/([A-Z])/g, ' $1').trim());
    this.root.querySelector('.unitInfoContent').innerHTML = stats + body;
    this.show();
  }
}
