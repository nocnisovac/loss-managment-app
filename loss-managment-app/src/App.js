import React, { createContext, useContext, useMemo, useState, useEffect } from "react";

import steps from "./data/steps.json";

const LOCK_ON_COMPLETE = true;

const RAW_STEPS = steps;

// ---------- Context ----------
const GlobalInputsContext = createContext(null);

function GlobalInputsProvider({ children }) {
  const [inputs, setInputs] = useState({});
  function setValue(fieldId, value) {
    setInputs((prev) => ({ ...prev, [fieldId]: value }));
  }
  function resetInputs() {
    setInputs({});
  }

  // Clear on refresh (explicit; we do not persist anywhere)
  useEffect(() => {
    const clearOnRefresh = () => setInputs({});
    window.addEventListener("beforeunload", clearOnRefresh);
    return () => window.removeEventListener("beforeunload", clearOnRefresh);
  }, []);

  const value = useMemo(() => ({ inputs, setValue, resetInputs }), [inputs]);
  return <GlobalInputsContext.Provider value={value}>{children}</GlobalInputsContext.Provider>;
}

function useGlobalInputs() {
  const ctx = useContext(GlobalInputsContext);
  if (!ctx) throw new Error("useGlobalInputs must be used within GlobalInputsProvider");
  return ctx;
}

// ---------- Utils ----------
function classNames() {
  return Array.from(arguments).filter(Boolean).join(" ");
}
function uniqueKeyForStep(step, idx) {
  return `${step.id}-${idx}`;
}
function validateRequired(requiredInputs, inputsMap) {
  const errors = {};
  (requiredInputs || []).forEach((f) => {
    if (f && f.required) {
      const v = (inputsMap && inputsMap[f.fieldId]) || "";
      if (("" + v).trim() === "") errors[f.fieldId] = "Required";
    }
  });
  return errors;
}
function nextCompletedState(lock, currentCompleted) {
  return lock && currentCompleted ? false : true;
}
function computePercent(total, completed) {
  return total ? Math.min(100, Math.max(0, (completed / total) * 100)) : 0;
}

// ---------- UI Bits ----------
function triggerLabel(completed) {
  return completed ? "Completed" : "Start";
}
function triggerClasses(completed) {
  return completed ? "px-3 py-2 text-sm rounded-xl bg-emerald-600 text-white hover:bg-emerald-700" : "px-3 py-2 text-sm rounded-xl border border-gray-300 hover:bg-gray-50";
}

function ProgressBar({ percent, label }) {
  return (
    <div className="mb-4">
      <div className="flex justify-between mb-1 text-sm">
        <span className="font-medium text-gray-800">{label}</span>
        <span>{Math.round(percent)}%</span>
      </div>
      <div className="h-2 overflow-hidden bg-gray-200 rounded-full">
        <div className="h-2 bg-emerald-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function AllDoneModal({ open, onRestart, onFinish }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative z-10 w-[90%] max-w-md bg-white rounded-2xl p-5 shadow-xl">
        <h2 className="mb-2 text-xl font-bold">All steps are completed</h2>
        <p className="mb-4 text-sm text-gray-600">You can restart the workflow or finish.</p>
        <div className="flex justify-end gap-2">
          <button onClick={onRestart} className="px-3 py-2 border border-gray-300 rounded-xl hover:bg-gray-50">
            Restart
          </button>
          <button onClick={onFinish} className="px-3 py-2 text-white bg-gray-900 rounded-xl hover:bg-black">
            Finish
          </button>
        </div>
      </div>
    </div>
  );
}

function FilterBar({ categories, active, onChange }) {
  return (
    <div className="flex flex-wrap w-full gap-2 mb-4">
      {["All", ...categories].map((cat) => (
        <button key={cat} onClick={() => onChange(cat)} className={classNames("px-3 py-2 rounded-xl text-sm font-medium border", active === cat ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-700 border-gray-300 hover:border-gray-400")}>
          {cat}
        </button>
      ))}
    </div>
  );
}

function StatusBadge({ status, completed }) {
  if (completed) return <span className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full bg-emerald-100 text-emerald-800">Completed</span>;
  const base = "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs";
  if (status === "In Progress") return <span className={classNames(base, "bg-amber-100 text-amber-800")}>In Progress</span>;
  return <span className={classNames(base, "bg-slate-100 text-slate-800")}>Pending</span>;
}

function StepForm({ step, errors = {}, onChangeField, readOnly }) {
  const gi = useGlobalInputs();
  const inputs = gi.inputs || {};
  return (
    <div className="grid grid-cols-1 gap-3 mt-3 sm:grid-cols-2">
      {(step.requiredInputs || []).map((field) => {
        const val = inputs[field.fieldId] || "";
        const err = errors[field.fieldId];
        const common = {
          id: `${step.id}-${field.fieldId}`,
          name: field.fieldId,
          value: val,
          onChange: (e) => !readOnly && onChangeField(field.fieldId, e.target.value),
          readOnly,
          className: classNames("w-full rounded-lg border px-3 py-2 text-sm", readOnly ? "bg-gray-100 text-gray-600" : "", err ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-gray-300"),
        };
        return (
          <label key={field.fieldId} className="flex flex-col gap-1">
            <span className="text-sm font-medium text-gray-800">
              {field.label}
              {field.required && <span className="text-red-600">*</span>}
            </span>
            {field.type === "textarea" ? <textarea rows={4} {...common} /> : <input type={field.type} {...common} />}
            {err && <span className="text-xs text-red-600">{err}</span>}
          </label>
        );
      })}
    </div>
  );
}

function StepRow({ step, idx, onCompleteChange, resetSignal }) {
  const gi = useGlobalInputs();
  const inputs = gi.inputs;
  const setValue = gi.setValue;

  const [expanded, setExpanded] = useState(false);
  const [completed, setCompleted] = useState(step.isCompleted);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (typeof onCompleteChange === "function") onCompleteChange(uniqueKeyForStep(step, idx), completed);
  }, []);
  useEffect(() => {
    setCompleted(step.isCompleted);
    setErrors({});
  }, [resetSignal, step.isCompleted]);

  function validate() {
    const errs = validateRequired(step.requiredInputs, inputs);
    setErrors(errs);
    return errs;
  }

  function handleChange(fieldId, value) {
    setValue(fieldId, value);
    setErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  }

  function onClickComplete() {
    if (completed && LOCK_ON_COMPLETE) {
      setCompleted(false);
      if (typeof onCompleteChange === "function") onCompleteChange(uniqueKeyForStep(step, idx), false);
      return;
    }
    const errs = validate();
    if (Object.keys(errs).length) return;
    setCompleted(true);
    setExpanded(false); // auto-collapse on successful completion
    if (typeof onCompleteChange === "function") onCompleteChange(uniqueKeyForStep(step, idx), true);
  }

  const readOnly = LOCK_ON_COMPLETE && completed;

  return (
    <div className="p-4 bg-white border border-gray-200 shadow-sm rounded-2xl" data-testid="step-card">
      {/* Desktop header */}
      <div className="hidden sm:grid sm:grid-cols-12 sm:items-center sm:gap-3">
        <div className="sm:col-span-2">
          <StatusBadge status={step.status} completed={completed} />
        </div>
        <div className="font-semibold break-words sm:col-span-6">{step.stepTitle}</div>
        <div className="text-sm text-gray-600 sm:col-span-1">{step.category}</div>
        <div className="flex justify-end gap-2 sm:col-span-3">
          <button
            className={triggerClasses(completed)}
            onClick={function () {
              setExpanded(function (s) {
                return !s;
              });
            }}
            aria-expanded={expanded}
            title={completed ? "Completed" : "Start"}
          >
            {triggerLabel(completed)}
          </button>
        </div>
      </div>

      {/* Mobile simplified header */}
      <div className="flex flex-col gap-2 sm:hidden">
        <div className="flex items-center justify-between">
          <StatusBadge status={step.status} completed={completed} />
          <span className="text-xs text-gray-600">{step.category}</span>
        </div>
        <div className="font-semibold text-gray-900 break-words">{step.stepTitle}</div>
        <div className="flex gap-2">
          <button
            className={"flex-1 " + triggerClasses(completed)}
            onClick={function () {
              setExpanded(function (s) {
                return !s;
              });
            }}
            aria-expanded={expanded}
            title={completed ? "Completed" : "Start"}
          >
            {triggerLabel(completed)}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pt-3 mt-3 border-t">
          {/* Dropdown panel with actions */}
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-700">Actions</span>
            <div className="relative">
              <div className="flex gap-2 p-2 bg-white border border-gray-200 shadow-sm rounded-xl">
                {!completed ? (
                  <button className="px-3 py-1.5 text-sm rounded-lg bg-gray-900 text-white hover:bg-black" onClick={onClickComplete}>
                    Mark as Complete
                  </button>
                ) : LOCK_ON_COMPLETE ? (
                  <button className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 hover:bg-gray-50" onClick={onClickComplete} title="Reopen step for editing">
                    Reopen
                  </button>
                ) : (
                  <span className="px-3 py-1.5 text-sm rounded-lg bg-emerald-600 text-white">Completed</span>
                )}
              </div>
            </div>
          </div>
          <StepForm step={step} errors={errors} onChangeField={handleChange} readOnly={readOnly} />
        </div>
      )}
    </div>
  );
}

function ConsoleBody() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [completedByKey, setCompletedByKey] = useState({});
  const [resetSignal, setResetSignal] = useState(0);
  const [showAllDone, setShowAllDone] = useState(false);
  const gi = useGlobalInputs();

  const categories = useMemo(() => [...new Set(RAW_STEPS.map((s) => s.category))], []);
  const visibleSteps = useMemo(() => RAW_STEPS.filter((s) => activeCategory === "All" || s.category === activeCategory), [activeCategory]);

  const totalSteps = RAW_STEPS.length;
  const completedCount = Object.values(completedByKey).filter(Boolean).length;
  const percent = computePercent(totalSteps, completedCount);

  useEffect(() => {
    setShowAllDone(totalSteps > 0 && completedCount === totalSteps);
  }, [completedCount, totalSteps]);

  function handleCompleteChange(key, isDone) {
    setCompletedByKey((prev) => ({ ...prev, [key]: !!isDone }));
  }
  function handleRestart() {
    setCompletedByKey({});
    setResetSignal((n) => n + 1);
    gi.resetInputs();
    setShowAllDone(false);
  }
  function handleFinish() {
    setShowAllDone(false);
  }

  // Dev Tests (console)
  useEffect(() => {
    try {
      const a = uniqueKeyForStep({ id: "S6" }, 0),
        b = uniqueKeyForStep({ id: "S6" }, 1);
      if (a === b) throw new Error("Keys for duplicate ids should differ");
      if (Math.round(computePercent(4, 2)) !== 50) throw new Error("Percent calc failed");
      const errs = validateRequired([{ fieldId: "x", required: true }], { x: "" });
      if (!errs.x) throw new Error("Required validator failed");
      if (!(nextCompletedState(true, false) === true && nextCompletedState(true, true) === false)) throw new Error("nextCompletedState failed");
      // extra guard: trigger label/class helpers
      if (triggerLabel(false) !== "Start" || triggerLabel(true) !== "Completed") throw new Error("triggerLabel mismatch");
      if (!triggerClasses(false).includes("border") || !triggerClasses(true).includes("bg-emerald")) throw new Error("triggerClasses mismatch");
      console.log("%cDevTests passed", "color:green");
    } catch (e) {
      console.error("DevTests failed", e);
    }
  }, []);

  return (
    <>
      <div className="w-full min-h-screen bg-gray-50">
        <div className="max-w-5xl px-4 py-6 mx-auto">
          <header className="mb-4">
            <h1 className="text-2xl font-bold sm:text-3xl">Loss Management Console</h1>
            <p className="mt-1 text-sm text-gray-600">Manage post-loss workflow steps. Refreshing the page clears all fields.</p>
          </header>
          <ProgressBar percent={percent} label={`${completedCount} / ${totalSteps} completed`} />
          <FilterBar categories={categories} active={activeCategory} onChange={setActiveCategory} />
          <div className="grid grid-cols-1 gap-3">
            {visibleSteps.map((step, idx) => (
              <StepRow key={uniqueKeyForStep(step, idx)} step={step} idx={idx} onCompleteChange={handleCompleteChange} resetSignal={resetSignal} />
            ))}
          </div>
        </div>
      </div>
      <AllDoneModal open={showAllDone} onRestart={handleRestart} onFinish={handleFinish} />
    </>
  );
}

export default function LossManagementConsole() {
  return (
    <GlobalInputsProvider>
      <ConsoleBody />
    </GlobalInputsProvider>
  );
}
