import { DESIGN_OPTIONS, SOCIAL_NETWORKS, THEMES } from '@lumen/shared-contracts/enums';
import { Schema } from 'mongoose';
import { isCalendarDate } from '../../common/dates.js';
import { defineModel } from '../../common/model.js';
import { LANGUAGES, localized } from '../../common/localized.js';
import { linkField } from '../../common/validators.js';
import { mediaRef } from '../media/media.model.js';

const hexColor = { type: String, match: /^#[0-9a-f]{6}$/i };
const choice = (values) => ({ type: String, enum: values, default: values[0] });
const minutes = { type: Number, min: 0, max: 1440 };

const settingSchema = new Schema(
  {
    _id: { type: String, default: 'site' },
    siteName: localized(),
    siteDescription: localized({ maxlength: 400 }),
    logo: mediaRef,
    logoDark: mediaRef,
    favicon: mediaRef,
    colors: {
      primary: { ...hexColor, default: '#D7141F' },
      primaryDark: { ...hexColor, default: '#FF4B52' },
    },
    design: {
      radius: choice(DESIGN_OPTIONS.radius),
      headings: choice(DESIGN_OPTIONS.headings),
      heroHeight: choice(DESIGN_OPTIONS.heroHeight),
    },
    defaultTheme: { type: String, enum: THEMES, default: 'system' },
    defaultLanguage: { type: String, enum: LANGUAGES, default: 'ka' },
    activeLanguages: {
      type: [{ type: String, enum: LANGUAGES }],
      default: LANGUAGES,
      validate: { validator: (list) => list.length > 0, message: 'required' },
    },
    showPrices: { type: Boolean, default: true },
    contact: {
      phone: { type: String, trim: true, maxlength: 40, default: '' },
      email: { type: String, trim: true, maxlength: 160, default: '' },
      whatsapp: { type: String, trim: true, maxlength: 40, default: '' },
      viber: { type: String, trim: true, maxlength: 40, default: '' },
      messenger: { ...linkField },
      isSample: { type: Boolean, default: false },
    },
    social: [
      {
        _id: false,
        network: { type: String, enum: SOCIAL_NETWORKS },
        url: { ...linkField, required: true },
      },
    ],
    announcement: { active: { type: Boolean, default: false }, text: localized(), link: { ...linkField } },
    notificationEmail: { type: String, trim: true, maxlength: 160, default: '' },
    seo: {
      titleSuffix: { type: String, trim: true, maxlength: 60, default: 'Lumen Automotive' },
      googleVerification: { type: String, trim: true, maxlength: 120, default: '', match: /^[\w-]*$/ },
      analyticsId: { type: String, trim: true, maxlength: 30, default: '', match: /^(G-[A-Z0-9]+)?$/ },
      shareImage: mediaRef,
      allowIndexing: { type: Boolean, default: true },
    },
    vin: {
      enabled: { type: Boolean, default: true },
      provider: { type: String, enum: ['nhtsa'], default: 'nhtsa' },
    },
    booking: {
      enabled: { type: Boolean, default: true },
      slotMinutes: { type: Number, min: 10, max: 240, default: 30 },
      capacity: { type: Number, min: 1, max: 50, default: 2 },
      leadTimeHours: { type: Number, min: 0, max: 168, default: 2 },
      maxDaysAhead: { type: Number, min: 1, max: 365, default: 60 },
      hours: [
        {
          _id: false,
          day: { type: Number, min: 0, max: 6, required: true },
          closed: { type: Boolean, default: false },
          open: { ...minutes, default: 570 },
          close: { ...minutes, default: 1170 },
        },
      ],
      closedDates: [
        {
          _id: false,
          date: {
            type: String,
            required: true,
            validate: { validator: isCalendarDate, message: 'invalid_date' },
          },
          reason: { type: String, maxlength: 200, default: '' },
        },
      ],
    },
  },
  { timestamps: true },
);

export const Setting = defineModel('Setting', settingSchema, { publicView: 'public_settings' });
