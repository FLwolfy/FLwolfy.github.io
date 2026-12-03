const { createHash } = require('node:crypto');

const list = value => value == null ? [] : Array.isArray(value) ? value : [value];
const slugPattern = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;
const validName = name => typeof name === 'string' && name.trim() && !(name in Object.prototype);
const autoTagSlug = name => `tag_${createHash('sha1').update(name).digest('hex').slice(0, 12)}`;

function createTaxonomy(data) {
  const categoryMap = new Map();
  const tagMap = new Map();
  const tagOwners = new Map();
  const tree = data?.categories;

  function addCategories(entries) {
    if (!Array.isArray(entries)) throw new Error('blog/taxonomy.yml: categories and children must be lists');
    const siblings = new Set();
    for (const { name, slug, children } of entries) {
      if (!validName(name) || !slugPattern.test(slug ?? '') || categoryMap.has(name) || siblings.has(slug)) {
        throw new Error(`blog/taxonomy.yml: invalid or duplicate category ${name} (${slug})`);
      }
      categoryMap.set(name, slug);
      siblings.add(slug);
      if (children != null) addCategories(children);
    }
  }

  function addTag(name, slug, file) {
    if (!validName(name) || !slugPattern.test(slug ?? '') || (tagOwners.has(slug) && tagOwners.get(slug) !== name)) {
      throw new Error(`${file}: invalid tag name or conflicting slug for "${name}" (${slug})`);
    }
    tagMap.set(name, slug);
    tagOwners.set(slug, name);
  }

  addCategories(tree);
  for (const [name, slug] of Object.entries(data.tags ?? {})) addTag(name, slug, 'blog/taxonomy.yml');

  function validatePost(meta, file) {
    const categories = list(meta.categories || meta.category);
    const paths = categories.some(Array.isArray) ? categories.map(list) : [categories];
    for (const hierarchy of paths) {
      let entries = tree;
      for (const [i, name] of hierarchy.entries()) {
        const entry = entries.find(category => category.name === name);
        if (!entry) throw new Error(`${file}: undeclared category "${hierarchy.slice(0, i + 1).join(' > ')}" (see blog/taxonomy.yml)`);
        entries = entry.children ?? [];
      }
    }
    for (const tag of list(meta.tags || meta.tag)) {
      const name = String(tag);
      if (!tagMap.has(name)) addTag(name, autoTagSlug(name), file);
    }
  }

  return {
    validatePost,
    config: () => ({ category_map: Object.fromEntries(categoryMap), tag_map: Object.fromEntries(tagMap) }),
  };
}

module.exports = { createTaxonomy, autoTagSlug };
