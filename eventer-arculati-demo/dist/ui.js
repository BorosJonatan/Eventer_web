export const routeLink = (id, label, style = 'secondary') =>
  `<a class="${style}" href="#nezet/${id}">${label}</a>`;

export const pill = (label, tone = 'blue') => `<span class="pill ${tone}">${label}</span>`;

export const panel = (title, body, action = '') =>
  `<section class="panel reference-panel"><div class="panel-head"><h2>${title}</h2>${action}</div>${body}</section>`;

export const note = (title, copy, tone = 'blue') =>
  `<div class="callout ${tone}"><strong>${title}</strong><p>${copy}</p></div>`;

export const table = (columns, rows) => `<div class="table-wrap"><table><thead><tr>${columns.map(column =>
  `<th scope="col"${column ? '' : ' aria-label="Műveletek"'}>${column}</th>`).join('')}</tr></thead><tbody>${rows.map(row =>
  `<tr>${row.map((cell, position) => position === 0
    ? `<th scope="row">${cell}</th>` : `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

export const list = items => `<ul class="reference-list">${items.map(([title, meta, tail = '']) =>
  `<li><div><strong>${title}</strong><span>${meta}</span></div>${tail}</li>`).join('')}</ul>`;

let fieldNumber = 0;

export function field(label, control, hint = '') {
  const id = `field-label-${++fieldNumber}`;
  const hintId = `${id}-hint`;
  const attributes = `aria-labelledby="${id}"${hint ? ` aria-describedby="${hintId}"` : ''}`;
  const labelledControl = control.replace(/^<(input|select|textarea)\b/, `<$1 ${attributes}`);
  return `<label class="reference-field"><span id="${id}">${label}</span>${labelledControl}${
    hint ? `<small id="${hintId}">${hint}</small>` : ''}</label>`;
}

export const actions = (...links) => `<div class="reference-actions">${links.join('')}</div>`;

export const select = (options, attributes = '') => `<select ${attributes}>${options.map(option =>
  `<option>${option}</option>`).join('')}</select>`;

export const searchTable = (placeholder, columns, rows) => `
  <div class="table-search">${field('Keresés', `<input type="search" data-table-search placeholder="${placeholder}">`)}
  ${table(columns, rows)}<p class="quiet table-empty" hidden>Nincs találat.</p></div>`;

export const form = (body, label, result) => `<form class="reference-form" data-result="${result}">${body}
  <div class="form-footer"><button class="primary">${label}</button><p role="status"></p></div></form>`;

export const dialog = (id, title, body, confirm, result, tone = 'primary') => `
  <button class="${tone}" data-open="${id}">${confirm}</button>
  <dialog id="${id}" class="reference-dialog" data-reference-dialog aria-labelledby="${id}-title">
    <form method="dialog"><h2 id="${id}-title">${title}</h2>${body}
      <div class="dialog-actions"><button class="secondary" value="cancel" formnovalidate>Mégse</button>
        <button class="${tone}" value="confirm">${confirm}</button></div>
    </form>
  </dialog><p class="reference-result" data-result-for="${id}" data-message="${result}" role="status"></p>`;
