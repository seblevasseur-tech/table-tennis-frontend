import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div class="backdrop" (click)="cancel.emit()">
        <div class="dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <h3>Modifications non enregistrées</h3>
          <p>
            Vous avez des modifications en cours sur cette fiche.
            Voulez-vous enregistrer avant de fermer ?
          </p>
          <div class="actions">
            <button type="button" class="btn btn-primary" (click)="saveAndClose.emit()" [disabled]="saving()">
              {{ saving() ? 'Enregistrement...' : 'Enregistrer et fermer' }}
            </button>
            <button type="button" class="btn btn-danger-outline" (click)="discardAndClose.emit()" [disabled]="saving()">
              Fermer sans enregistrer
            </button>
            <button type="button" class="btn btn-ghost" (click)="cancel.emit()" [disabled]="saving()">
              Annuler
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 16px;
      z-index: 1000;
    }
    @media (min-width: 640px) {
      .backdrop { align-items: center; }
    }
    .dialog {
      width: 100%;
      max-width: 400px;
      background: var(--surface);
      border-radius: 18px;
      padding: 20px;
      box-shadow: var(--shadow-md);
    }
    h3 {
      margin: 0 0 8px;
      font-size: 18px;
      font-weight: 700;
    }
    p {
      margin: 0 0 18px;
      font-size: 14px;
      line-height: 1.5;
      color: var(--text-muted);
    }
    .actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .btn {
      width: 100%;
      min-height: 46px;
      border-radius: 12px;
      font-size: 15px;
      font-weight: 600;
      border: 1px solid transparent;
      padding: 10px 14px;
    }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-primary {
      background: var(--primary);
      color: #fff;
    }
    .btn-danger-outline {
      background: var(--danger-soft);
      color: var(--danger);
      border-color: #fecaca;
    }
    .btn-ghost {
      background: var(--surface-muted);
      color: var(--text);
      border-color: var(--border);
    }
  `],
})
export class ConfirmDialogComponent {
  readonly open = input<boolean>(false);
  readonly saving = input<boolean>(false);
  readonly saveAndClose = output<void>();
  readonly discardAndClose = output<void>();
  readonly cancel = output<void>();
}
