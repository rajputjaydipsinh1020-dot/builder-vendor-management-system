"use client";
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ModuleRow, RightRow } from "@/lib/types";

const cell = (moduleId: string, rightId: string) => `${moduleId}:${rightId}`;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description The role form's table: every module as a row, every right as a column, a checkbox in
 * each cell, plus "all" checkboxes per row and per column. Posts the checked cells as "perm".
 */
export function PermissionMatrix({ modules, rights, granted, locked = false }: { modules: ModuleRow[]; rights: RightRow[]; granted: string[]; locked?: boolean }) {
  const everything = modules.flatMap((m) => rights.map((r) => cell(m.id, r.id)));
  // locked (Super Admin): every cell is ticked and cannot be changed.
  const [checked, setChecked] = useState(() => new Set(locked ? everything : granted));

  function toggle(keys: string[], on: boolean) {
    setChecked((prev) => {
      const next = new Set(prev);
      keys.forEach((key) => (on ? next.add(key) : next.delete(key)));
      return next;
    });
  }
  const allOf = (keys: string[]) => keys.length > 0 && keys.every((key) => checked.has(key));
  const rowKeys = (m: ModuleRow) => rights.map((r) => cell(m.id, r.id));
  const colKeys = (r: RightRow) => modules.map((m) => cell(m.id, r.id));

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Module</TableHead>
            {rights.map((right) => (
              <TableHead key={right.id} className="text-center capitalize">
                <span className="flex flex-col items-center gap-1.5">
                  {right.name}
                  <Checkbox disabled={locked} aria-label={`All modules: ${right.name}`} checked={allOf(colKeys(right))} onCheckedChange={(on) => toggle(colKeys(right), on === true)} />
                </span>
              </TableHead>
            ))}
            <TableHead className="text-center">All</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {modules.map((module) => (
            <TableRow key={module.id}>
              <TableCell className="font-medium">{module.name}</TableCell>
              {rights.map((right) => (
                <TableCell key={right.id} className="text-center">
                  <Checkbox disabled={locked} className="mx-auto" aria-label={`${module.name}: ${right.name}`} checked={checked.has(cell(module.id, right.id))}
                    onCheckedChange={(on) => toggle([cell(module.id, right.id)], on === true)} />
                </TableCell>
              ))}
              <TableCell className="text-center">
                <Checkbox disabled={locked} className="mx-auto" aria-label={`${module.name}: all rights`} checked={allOf(rowKeys(module))} onCheckedChange={(on) => toggle(rowKeys(module), on === true)} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!locked && [...checked].map((key) => <input key={key} type="hidden" name="perm" value={key} />)}
    </div>
  );
}
