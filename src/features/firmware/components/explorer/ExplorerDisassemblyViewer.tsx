'use client';

import React from 'react';
import {
  Search,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { DisassemblyResponse, DisassemblyInstruction } from '../../types';

interface ExplorerDisassemblyViewerProps {
  disasmData: DisassemblyResponse | null;
  disasmLoading: boolean;
  disasmError: string | null;
  disasmOffset: number;
  setDisasmOffset: React.Dispatch<React.SetStateAction<number>>;
  disasmLimit: number;
  disasmJumpInput: string;
  setDisasmJumpInput: (val: string) => void;
  disasmSearchQuery: string;
  setDisasmSearchQuery: (val: string) => void;
}

export function ExplorerDisassemblyViewer({
  disasmData,
  disasmLoading,
  disasmError,
  disasmOffset,
  setDisasmOffset,
  disasmLimit,
  disasmJumpInput,
  setDisasmJumpInput,
  disasmSearchQuery,
  setDisasmSearchQuery,
}: ExplorerDisassemblyViewerProps) {
  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disasmJumpInput.trim()) return;
    const parsed = parseInt(disasmJumpInput, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      const maxOffset = Math.max(0, (disasmData?.total_instructions || 0) - 1);
      setDisasmOffset(Math.min(parsed, maxOffset));
    }
  };

  const getMnemonicStyle = (mnemonic: string) => {
    const m = mnemonic.toLowerCase();
    if (['call', 'bl', 'blr', 'jal', 'jalr', 'callq'].includes(m)) {
      return 'text-purple-400 font-bold';
    }
    if (['jmp', 'b', 'bx', 'beq', 'bne', 'bgt', 'blt', 'bge', 'ble', 'j', 'jz', 'jnz', 'je', 'jne'].some((p) => m.startsWith(p))) {
      return 'text-amber-400 font-bold';
    }
    if (['ret', 'retq', 'bx lr', 'sysret', 'rfe'].includes(m)) {
      return 'text-rose-400 font-bold';
    }
    if (['cmp', 'test', 'tst'].includes(m)) {
      return 'text-indigo-400 font-semibold';
    }
    return 'text-cyan-400';
  };

  return (
    <>
      {/* Disassembly Meta & Instructions Toolbar */}
      <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-muted)]">
          {disasmData?.architecture && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-400 border border-purple-500/20">
              {disasmData.architecture}
            </span>
          )}
          <span>
            Total Inst:{' '}
            <strong className="text-purple-400">
              {disasmData?.total_instructions ? disasmData.total_instructions.toLocaleString() : '0'}
            </strong>
          </span>
          {disasmData && (
            <span>
              Range:{' '}
              <strong className="text-[var(--text-primary)]">
                {disasmData.total_instructions === 0 ? 0 : disasmOffset + 1} - {Math.min(disasmData.total_instructions, disasmOffset + disasmLimit)}
              </strong>
            </span>
          )}
        </div>

        {/* Instruction Search & Jump */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex items-center">
            <Search size={12} className="absolute left-2.5 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Filter opcode, mnemonic..."
              value={disasmSearchQuery}
              onChange={(e) => setDisasmSearchQuery(e.target.value)}
              className="pl-7 pr-2.5 py-1 text-[11px] rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-purple-500 w-36 sm:w-44 transition-all"
            />
            {disasmSearchQuery && (
              <button
                type="button"
                onClick={() => setDisasmSearchQuery('')}
                className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5"
              >
                &times;
              </button>
            )}
          </div>

          <form onSubmit={handleJumpSubmit} className="flex items-center gap-1">
            <input
              type="text"
              placeholder="Jump #"
              value={disasmJumpInput}
              onChange={(e) => setDisasmJumpInput(e.target.value)}
              className="px-2 py-1 text-[11px] rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-purple-500 w-20 font-mono"
            />
            <button
              type="submit"
              className="px-2 py-1 rounded-lg text-[11px] font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
            >
              Go
            </button>
          </form>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDisasmOffset(0)}
              disabled={disasmOffset === 0 || disasmLoading}
              className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
              title="First instruction"
            >
              <ChevronsLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => setDisasmOffset((prev) => Math.max(0, prev - disasmLimit))}
              disabled={disasmOffset === 0 || disasmLoading}
              className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
              title="Previous instructions"
            >
              <ChevronLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (disasmData?.next_offset !== null && disasmData?.next_offset !== undefined) {
                  setDisasmOffset(disasmData.next_offset);
                } else {
                  setDisasmOffset((prev) => prev + disasmLimit);
                }
              }}
              disabled={!disasmData?.has_more || disasmLoading}
              className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
              title="Next instructions"
            >
              <ChevronRight size={13} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (disasmData?.total_instructions) {
                  const lastOffset = Math.max(0, disasmData.total_instructions - disasmLimit);
                  setDisasmOffset(lastOffset);
                }
              }}
              disabled={!disasmData?.has_more || disasmLoading}
              className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
              title="Last instructions"
            >
              <ChevronsRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Disassembly Table Content */}
      <div className="flex-1 overflow-auto p-4 font-mono text-xs bg-[var(--bg-card)] select-text">
        {disasmLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-center text-xs text-[var(--text-muted)] space-y-2">
            <Loader2 size={20} className="animate-spin text-purple-400" />
            <span>Extracting machine instructions via objdump engine...</span>
          </div>
        ) : disasmError ? (
          <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-300 text-xs space-y-1">
            <p className="font-bold flex items-center gap-2">
              <AlertCircle size={15} /> Unable to Disassemble Binary
            </p>
            <p className="text-[11px]">{disasmError}</p>
          </div>
        ) : disasmData?.instructions && disasmData.instructions.length > 0 ? (
          <div className="min-w-[650px]">
            <div className="grid grid-cols-12 pb-2 mb-2 border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] select-none">
              <span className="col-span-2 text-indigo-400">Address</span>
              <span className="col-span-3 text-[var(--text-muted)]">Opcodes</span>
              <span className="col-span-2 text-purple-400">Mnemonic</span>
              <span className="col-span-3 text-[var(--text-primary)]">Operands</span>
              <span className="col-span-2 text-emerald-400">Symbol / Target</span>
            </div>

            <div className="space-y-0.5">
              {(() => {
                const q = disasmSearchQuery.toLowerCase();
                const filtered = disasmSearchQuery
                  ? disasmData.instructions.filter(
                      (i: DisassemblyInstruction) =>
                        i.address.toLowerCase().includes(q) ||
                        i.mnemonic.toLowerCase().includes(q) ||
                        i.operands.toLowerCase().includes(q) ||
                        (i.comment && i.comment.toLowerCase().includes(q))
                    )
                  : disasmData.instructions;

                if (filtered.length === 0) {
                  return (
                    <div className="py-12 text-center text-xs text-[var(--text-muted)] italic">
                      No instructions match "{disasmSearchQuery}"
                    </div>
                  );
                }

                return filtered.map((inst: DisassemblyInstruction, idx: number) => {
                  const mnemonicStyle = getMnemonicStyle(inst.mnemonic);

                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-12 items-center hover:bg-[var(--bg-elevated)] rounded px-1 py-0.5 transition-colors font-mono text-[11.5px]"
                    >
                      <span className="col-span-2 text-indigo-400 font-bold opacity-90 select-none">
                        0x{inst.address}
                      </span>
                      <span className="col-span-3 text-[var(--text-muted)] tracking-wider text-[11px] truncate">
                        {inst.opcodes}
                      </span>
                      <span className={`col-span-2 ${mnemonicStyle}`}>
                        {inst.mnemonic}
                      </span>
                      <span className="col-span-3 text-[var(--text-primary)] truncate font-semibold">
                        {inst.operands || '-'}
                      </span>
                      <span className="col-span-2 text-emerald-400/90 text-[11px] truncate">
                        {inst.comment ? `<${inst.comment}>` : ''}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-[var(--text-muted)] italic">
            No disassembled instructions available for this file format or section.
          </div>
        )}
      </div>
    </>
  );
}
