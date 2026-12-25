import { describe, expect, it } from "vitest";
import { query, type Task } from "@/lib/api";
import { initialValues, toUpdate, validateTask } from "@/lib/task-form";

const task = {
  title: "Launch film",
  client_id: "c1",
  assigned_to: "u1",
  due_date: "2026-12-01",
  notes: null,
  status: "editing",
} as Task;

describe("task form", () => {
  it("sends nothing when nothing changed", () => {
    expect(toUpdate(task, initialValues(task))).toEqual({});
  });

  it("sends only the changed fields and never the status", () => {
    const values = { ...initialValues(task), assigned_to: "u2", notes: "  ", status: "done" };
    expect(toUpdate(task, values as never)).toEqual({ assigned_to: "u2" });
  });

  it("requires title, client, assignee and due date", () => {
    expect(Object.keys(validateTask({ ...initialValues(), title: "   " }))).toEqual([
      "title",
      "client_id",
      "assigned_to",
      "due_date",
    ]);
  });
});

describe("query", () => {
  it("leaves out empty and false values", () => {
    expect(query({ date: "", search: "a b", deleted: false, page: 1 })).toBe("?search=a+b&page=1");
    expect(query({ date: undefined })).toBe("");
  });
});
