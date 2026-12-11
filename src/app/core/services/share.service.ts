import { Injectable } from '@angular/core';
import { EquipmentTargetType } from '../models/equipment.models';

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'error';

export interface ShareEquipmentPayload {
  targetType: EquipmentTargetType;
  slug: string;
  brand: string;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class ShareService {
  buildShareUrl(targetType: EquipmentTargetType, slug: string): string {
    const segment = targetType === 'BLADE' ? 'blade' : 'rubber';
    return `${window.location.origin}/${segment}/${encodeURIComponent(slug)}`;
  }

  async shareEquipment(payload: ShareEquipmentPayload): Promise<ShareOutcome> {
    if (!payload.slug) return 'error';

    const url = this.buildShareUrl(payload.targetType, payload.slug);
    const fullName = payload.name.toLowerCase().startsWith(payload.brand.toLowerCase())
      ? payload.name
      : `${payload.brand} ${payload.name}`;
    const title = `${fullName} — PingMatch`;
    const typeLabel = payload.targetType === 'BLADE' ? 'ce bois' : 'ce revêtement';
    const text = `Regarde ${typeLabel} sur PingMatch : ${fullName}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        return 'shared';
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Fall through to clipboard copy if native share failed (e.g. desktop permissions)
      }
    }

    const copied = await this.copyToClipboard(url);
    return copied ? 'copied' : 'error';
  }

  private async copyToClipboard(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall back to legacy textarea copy
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
