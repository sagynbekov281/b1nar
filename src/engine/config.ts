import { z } from 'zod'
export const BlockSchema = z.object({ id: z.string(), type: z.string(), props: z.record(z.string()), style: z.record(z.string()).default({}), ref: z.string().optional() })
export const PageSchema = z.object({ id: z.string(), name: z.string(), path: z.string(), lang: z.string().default(''), title: z.string().default(''), description: z.string().default(''), blocks: z.array(BlockSchema) })
export const AssetSchema = z.object({ id: z.string(), name: z.string(), data: z.string() })
export const TableSchema = z.object({ name: z.string().regex(/^[a-zA-Z0-9_]+$/), x: z.number(), y: z.number(), public: z.boolean().default(false), fields: z.array(z.object({ name: z.string(), type: z.string() })) })
export type Table = z.infer<typeof TableSchema>
const Base = z.object({
  schema: z.array(TableSchema).default([]),
  id: z.string(), name: z.string().min(1), category: z.string(), templateId: z.string(),
  theme: z.object({ accent: z.string(), bg: z.string(), text: z.string(), font: z.string().default('system-ui, sans-serif'), head: z.string().default(''), radius: z.string().default('soft'), width: z.string().default('normal'), density: z.string().default('normal') }),
  features: z.array(z.string()), pages: z.array(PageSchema).min(1), assets: z.array(AssetSchema).default([]),
  overrides: z.record(z.string()).default({}),
  seq: z.record(z.number()).default({}),
  site: z.object({ lang: z.string().default('en'), description: z.string().default(''), ogImage: z.string().default(''), analytics: z.string().default(''), headHtml: z.string().default(''), css: z.string().default(''), url: z.string().default(''), routing: z.string().default('clean'), forms: z.object({ provider: z.string().default('none'), endpoint: z.string().default(''), key: z.string().default(''), success: z.string().default('Thanks! Your message was sent.'), error: z.string().default('Something went wrong. Please try again.') }).default({}), features: z.array(z.string()).default([]), cookieText: z.string().default('We use cookies to improve your experience.'), notFoundTitle: z.string().default('Page not found'), notFoundText: z.string().default('The page you are looking for does not exist.'), backend: z.object({ mode: z.string().default('node') }).default({}), shop: z.object({ mode: z.string().default('form'), currency: z.string().default('usd'), thanks: z.string().default('Thank you! We received your order.') }).default({}) }).default({}),
  shared: z.record(z.object({ type: z.string(), props: z.record(z.string()), style: z.record(z.string()).default({}) })).default({}),
})
// Migration: projects saved before pages existed had a flat `blocks` list
export const ProjectSchema = z.preprocess(v => {
  const o = v as { blocks?: unknown; pages?: unknown } | null
  return o && !o.pages && o.blocks ? { ...o, pages: [{ id: 'home', name: 'Home', path: '/', blocks: o.blocks }] } : v
}, Base)
export type Project = z.infer<typeof Base>
export type Block = z.infer<typeof BlockSchema>
export type Page = z.infer<typeof PageSchema>
export type Asset = z.infer<typeof AssetSchema>
