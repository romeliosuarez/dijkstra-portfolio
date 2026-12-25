export const letter = id => String.fromCharCode(64 + id);

export function createText(strings, lang) {
    const rules = new Intl.PluralRules(lang);
    const numbers = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
    const fill = (template, vars = {}) => template.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
    const number = value => (value === Infinity || value === undefined ? '∞' : numbers.format(value));

    return {
        strings,
        fill,
        number,
        plural: (forms, count, vars = {}) => fill(forms[rules.select(count)] ?? forms.other, { count: number(count), ...vars })
    };
}
