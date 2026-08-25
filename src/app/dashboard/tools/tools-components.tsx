'use client';
// src/app/dashboard/tools/tools-components.tsx
// Authoritative Pentoolkit V2 Security Tool Interfaces & Re-exports

import React from 'react';
import { ToolCard } from './tools-card';
import { ToolsCategorySection as CategorySection } from './tools-category-section';

export interface ToolGuide {
  target_types?: string[];
  placeholder?: string;
  default_target?: string;
  speed?: string;
  checks?: string[];
  usage_tip?: string;
}

export interface ToolEntry {
  id: string;
  name?: string;
  label: string;
  display_name?: string;
  description: string;
  category: string;
  color?: string;
  report_color?: string;
  report_icon?: string;
  has_options?: boolean;
  configurable?: boolean;
  enabled: boolean;
  capabilities?: string[];
  guide?: ToolGuide;
  options?: Record<string, any>;
  fields?: any[];
}

export { ToolCard, CategorySection };
