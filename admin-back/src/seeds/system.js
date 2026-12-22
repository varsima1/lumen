/** Records the application needs to run. Safe to execute repeatedly: existing records are kept. */
import { bySlug } from '@lumen/server-core/common/plugins';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Faq, Menu, Page } from '@lumen/server-core/modules/content/content.models';
import { cleanSections } from '../modules/content/sections.js';
import { SearchSynonym } from '@lumen/server-core/modules/search/search.models';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { Setting } from '@lumen/server-core/modules/settings/setting.model';
import { SYSTEM_ROLES } from '../modules/staff/permissions.js';
import { Role } from '../modules/staff/staff.models.js';
import { FAQS, MENUS, PAGES, SERVICES, SYNONYMS } from './systemContent.js';
import { TAXONOMY } from './taxonomy.js';

const createWhenEmpty = async (Model, records) => {
  if (await Model.exists({})) return;
  for (const record of records) await Model.create(record);
};

async function installCategories(nodes, parent = null) {
  for (const [order, { children = [], slug, ...data }] of nodes.entries()) {
    const existing = await Category.findOne(bySlug(slug));
    const category =
      existing ??
      (await Category.create({
        ...data,
        slug: { ka: slug, en: slug, ru: slug },
        parent: parent?._id ?? null,
        ancestors: parent ? [...parent.ancestors, parent._id] : [],
        order,
        status: 'published',
      }));
    await installCategories(children, category);
  }
}

const WORKING_HOURS = Array.from({ length: 7 }, (_, day) => ({
  day,
  closed: day === 0,
  open: 570,
  close: 1170,
}));

async function installSettings() {
  if (await Setting.exists({})) return;
  await Setting.create({
    siteName: { ka: 'Lumen Automotive', en: 'Lumen Automotive', ru: 'Lumen Automotive' },
    siteDescription: {
      ka: 'ავტოსერვისი, ავტონაწილები და საპოხი მასალები ერთ სივრცეში.',
      en: 'Workshop, spare parts and lubricants in one place.',
      ru: 'Автосервис, запчасти и смазочные материалы в одном месте.',
    },
    booking: { hours: WORKING_HOURS },
  });
}

export async function installSystemData() {
  for (const role of SYSTEM_ROLES)
    await Role.updateOne({ key: role.key }, { $setOnInsert: { ...role, system: true } }, { upsert: true });
  await installSettings();
  if (!(await Category.exists({}))) await installCategories(TAXONOMY);
  await createWhenEmpty(Service, SERVICES);
  await createWhenEmpty(Faq, FAQS);
  await createWhenEmpty(
    SearchSynonym,
    SYNONYMS.map((terms) => ({ terms })),
  );
  for (const menu of MENUS) if (!(await Menu.exists({ key: menu.key }))) await Menu.create(menu);
  for (const { sections, ...page } of PAGES) {
    if (await Page.exists({ key: page.key })) continue;
    const cleaned = cleanSections(sections);
    await Page.create({
      ...page,
      slug: { ka: page.key, en: page.key, ru: page.key },
      sections: cleaned,
      draftSections: cleaned,
      status: 'published',
      publishedAt: new Date(),
    });
  }
}
