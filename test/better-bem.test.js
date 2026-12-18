const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// Runs against the built package entry; `pretest` rebuilds dist/ from src/ first.
const bem = require('../dist/better-bem.js').default;

describe('classnames', () => {
    it('returns an empty string without input', () => {
        assert.equal(bem().cn, '');
    });

    it('accepts a single classname', () => {
        assert.equal(bem('header').cn, 'header');
    });

    it('splits whitespace separated classnames and drops duplicates', () => {
        assert.equal(bem('  header   title  header ').cn, 'header title');
    });

    it('uses object keys whose value is not false, null or undefined', () => {
        assert.equal(bem({ foo: true, bar: 0, prop: 'value', off: false, nil: null, undef: undefined }).cn, 'foo bar prop');
    });

    it('accepts arrays of strings and objects', () => {
        assert.equal(bem(['foo bar', { prop: 'value' }]).cn, 'foo bar prop');
    });

    it('ignores input that is not a string, object or array', () => {
        assert.equal(bem(42).cn, '');
        assert.equal(bem([42, true, 'header']).cn, 'header');
    });

    it('drops classnames that are not valid CSS classnames', () => {
        assert.equal(bem(['1bad', '-ok', '--bad', '_ok', 'a', 'bad@']).cn, '-ok _ok');
    });
});

describe('elements', () => {
    it('glues elements to the block with __', () => {
        assert.equal(bem('header').el('title').cn, 'header__title');
    });

    it('combines every block with every element', () => {
        assert.equal(bem('aa bb').el('cc dd').cn, 'aa__cc bb__cc aa__dd bb__dd');
    });

    it('chains elements', () => {
        assert.equal(bem('article').el('header').el('title').cn, 'article__header__title');
    });

    it('returns an empty string for an empty element', () => {
        assert.equal(bem('header').el().cn, '');
        assert.equal(bem('header').el([]).cn, '');
    });

    it('uses the element on its own when there is no block', () => {
        assert.equal(bem().el('title').cn, 'title');
    });
});

describe('modifiers', () => {
    it('adds the modified classname after the base classname', () => {
        assert.equal(bem('header').mod('large').cn, 'header header--large');
    });

    it('takes modifiers as the second argument of bem()', () => {
        assert.equal(bem('header', 'large').cn, 'header header--large');
    });

    it('maps string and number values to key-value modifiers', () => {
        assert.equal(
            bem('btn').mod({ foo: true, bar: 0, prop: 'value', off: false, nil: null }).cn,
            'btn btn--foo btn--bar-0 btn--prop-value',
        );
    });

    it('accepts arrays of strings and objects', () => {
        assert.equal(bem('btn').mod(['foo bar', { prop: 'value' }]).cn, 'btn btn--foo btn--bar btn--prop-value');
    });

    it('is inherited by elements further down the chain', () => {
        assert.equal(
            bem('article').el('header').mod('large').el('title').mod('red').cn,
            'article__header__title article__header__title--large article__header__title--red',
        );
    });

    it('matches the chaining example in the readme', () => {
        const header = bem('header');
        const title = header.el('text title');
        const blueTitle = title.mod({ color: 'blue' });
        const emphasizedText = blueTitle.el('emp').mod('bold');

        assert.equal(header.cn, 'header');
        assert.equal(title.cn, 'header__text header__title');
        assert.equal(blueTitle.cn, 'header__text header__title header__text--color-blue header__title--color-blue');
        assert.equal(
            emphasizedText.cn,
            'header__text__emp header__title__emp header__text__emp--color-blue header__title__emp--color-blue '
                + 'header__text__emp--bold header__title__emp--bold',
        );
    });

    it('does not change the object it is called on', () => {
        const header = bem('header');
        header.mod('large');
        header.el('title');
        assert.equal(header.cn, 'header');
    });
});

describe('classname maps (CSS Modules)', () => {
    const styles = {
        header: 'styles_header',
        header__title: 'styles_title',
        'header__title--blue': 'styles_title_blue',
    };

    it('outputs only mapped classnames when strict', () => {
        assert.equal(bem('header', 'blue', styles).cn, 'styles_header');
        assert.equal(bem('header', 'blue', styles).el('title').cn, 'styles_title styles_title_blue');
    });

    it('keeps unmapped classnames when not strict', () => {
        assert.equal(bem('header', 'blue', styles, false).cn, 'styles_header header--blue');
    });

    it('ignores an empty or non-object map', () => {
        assert.equal(bem('header', 'blue', {}).cn, 'header header--blue');
        assert.equal(bem('header', 'blue', 'styles').cn, 'header header--blue');
    });
});

describe('custom glue', () => {
    it('falls back to the default glue', () => {
        assert.equal(bem('element', [{ color: 'blue' }], {}, true).el('child').cn, 'element__child element__child--color-blue');
    });

    it('uses the given glue strings', () => {
        const glue = { el: '_', mod: '-', prop: '--' };
        assert.equal(bem('element', [{ color: 'blue' }], {}, true, glue).el('child').cn, 'element_child element_child-color--blue');
    });

    it('falls back per glue string that is not given', () => {
        assert.equal(bem('block', 'big', {}, true, { el: '-' }).el('part').cn, 'block-part block-part--big');
    });
});
