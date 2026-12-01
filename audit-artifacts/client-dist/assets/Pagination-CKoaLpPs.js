import{c as t,j as e}from"./index-BQH4qCux.js";import{C as n}from"./PageHeader-gRzrA87r.js";/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const l=t("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]);function o({meta:s,onPage:a}){return!s||s.totalPages<=1?null:e.jsxs("nav",{className:"mt-4 flex flex-wrap items-center justify-between gap-3 text-sm","aria-label":"Pagination",children:[e.jsxs("p",{className:"text-muted",children:["Page ",s.page," of ",s.totalPages," · ",s.total," records"]}),e.jsxs("div",{className:"flex gap-2",children:[e.jsxs("button",{className:"btn-secondary btn-sm",disabled:s.page<=1,onClick:()=>a(s.page-1),children:[e.jsx(n,{className:"h-4 w-4"})," Previous"]}),e.jsxs("button",{className:"btn-secondary btn-sm",disabled:s.page>=s.totalPages,onClick:()=>a(s.page+1),children:["Next ",e.jsx(l,{className:"h-4 w-4"})]})]})]})}export{o as P};
