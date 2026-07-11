import UnitInfo from 'components/Modal/UnitInfo.js';

/*
 * Attaches a small "unit guide" button next to the game's unit card.
 * Call once per page after the card canvas is in the DOM:
 *   attachUnitInfoButton(game, document.getElementById('field'));
 * The button follows card-change events: visible whenever a unit is carded.
 */
export default function attachUnitInfoButton(game, container) {
  const button = document.createElement('BUTTON');
  button.id = 'unit-info';
  button.type = 'button';
  button.title = 'Unit guide';
  button.textContent = 'ⓘ';
  button.style.display = 'none';
  container.appendChild(button);

  let unitInfo = null;
  button.addEventListener('click', () => {
    const unit = game.board.carded;
    if (!unit) return;
    if (!unitInfo) unitInfo = new UnitInfo();
    unitInfo.showUnit(unit);
  });

  // Update on EVERY card-change: unit->unit changes do not re-fire the
  // card's own show/hide edges, but must retarget the button.
  game.on('card-change', event => {
    button.style.display = event.nvalue ? '' : 'none';
  });

  return button;
}
