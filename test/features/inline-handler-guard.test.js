// 内联 onclick 的「手写引号 + jsStr()」反模式守卫。
//
// 背景（2026-12-03 线上真实事故）：
//   src/page.js 的回收站按钮写成
//     onclick="purgeTrash(\\'proto\\',\\' + jsStr(p.protoId) + '\\')"
//   jsStr() 自己就带单引号（src/ui/client/shared.js 里返回 escAttr(SQ + out + SQ)），
//   再手写一层引号，浏览器拿到的属性变成  onclick="purgeTrash('proto','ID'')"
//   —— 多一个引号，inline handler 语法错误，**点击完全没反应**：
//   没有 confirm、没有 toast、没有请求。页面 200、测试全绿，真机点才发现。
//
// 正确写法（两层上下文都不用反斜杠）：
//     const purgeCall = 'purgeTrash(' + jsStr('proto') + ',' + jsStr(p.protoId) + ')';
//     '... onclick="' + purgeCall + '">彻底删除</button>'
//
// 这个测试守「别再用反斜杠手工拼引号」这一条。用子串/括号匹配实现，
// 不写反斜杠正则（那正是本项目反复踩坑的地方）。
import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const FILES = ['src/page.js', 'src/admin-page.js'];
const BS = String.fromCharCode(92); // 反斜杠，源码里不写反斜杠字面量

/** 找出 `+ jsStr(` 这种拼接点，以及紧挨在它前面的几个字符 */
function concatPoints(src) {
  const out = [];
  let i = src.indexOf('+ jsStr(');
  while (i !== -1) {
    out.push({ at: i, before: src.slice(Math.max(0, i - 6), i) });
    i = src.indexOf('+ jsStr(', i + 1);
  }
  return out;
}

/** 从 openIndex 处的 `(` 找到配对的 `)`，返回其后 12 个字符 */
function tailAfterCall(src, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < src.length; i++) {
    if (src[i] === '(') depth++;
    else if (src[i] === ')') {
      depth--;
      if (depth === 0) return src.slice(i, i + 12);
    }
  }
  return '';
}

describe('inline handler 不能手写引号 + jsStr()', () => {
  for (const f of FILES) {
    const src = readFileSync(f, 'utf8');

    test(`${f}：\`+ jsStr(\` 前面没有手写的反斜杠引号`, () => {
      const bad = concatPoints(src).filter(p => p.before.includes(BS));
      expect(bad.map(p => src.slice(p.at - 40, p.at + 40))).toEqual([]);
    });

    test(`${f}：\`jsStr(...)\` 后面没有手写的反斜杠引号`, () => {
      const bad = [];
      let i = src.indexOf('jsStr(');
      while (i !== -1) {
        const callOpen = i + 'jsStr'.length;
        const tail = tailAfterCall(src, callOpen);
        if (tail.includes("' " + BS) || tail.includes("'" + BS) || tail.includes("'  " + BS)) bad.push(tail);
        i = src.indexOf('jsStr(', i + 1);
      }
      expect(bad).toEqual([]);
    });
  }

  test('守卫确实能抓到 2026-12-03 那版坏代码（不是空跑）', () => {
    // 用码点拼，避免把这个测试本身写成语法错误
    const Q = BS + "'";
    const badSrc = 'onclick="purgeTrash(' + Q + 'proto' + Q + ',' + Q +
      ' + jsStr(p.protoId) + ' + "'" + BS + "'" + ')"';
    expect(concatPoints(badSrc).some(p => p.before.includes(BS))).toBe(true);
    const idx = badSrc.indexOf('jsStr(');
    const tail = tailAfterCall(badSrc, idx + 4);
    expect(tail.includes("'" + BS)).toBe(true);
  });

  test('正写法不会被误判', () => {
    const good = [
      "const purgeCall = 'purgeTrash(' + jsStr('proto') + ',' + jsStr(p.protoId) + ')';",
      "return '<button onclick=\"' + purgeCall + '\">彻底删除</button>';",
      "<img onload=\"this.classList.add(" + BS + BS + "'" + "loaded" + BS + BS + "'" + ")\">",
    ].join('\n');
    expect(concatPoints(good).filter(p => p.before.includes(BS))).toEqual([]);
    const i = good.indexOf('jsStr(');
    const tail = tailAfterCall(good, i + 4);
    expect(tail.includes("'" + BS)).toBe(false);
  });
});
