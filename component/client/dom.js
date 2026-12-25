export const PREFIX = 'dv-';

export const byId = id => document.getElementById(`${PREFIX}${id}`);

export function element(name, { className, text, ...attributes } = {}, ...children) {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    node.append(...children);
    return node;
}
