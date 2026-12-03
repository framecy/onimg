// 回归：上传压缩包 / 文件夹后，原型名称默认值没被填进「原型名称」输入框。
//
// 历史 bug：setProtoFolder（选文件夹）有回填，setProtoFile（选 ZIP）漏了。
// 只选 ZIP 时名称一直空着，上传后标题变成「未命名原型」。
//
// 这里不引入 jsdom：从 renderPage 的真实产物里抽出这两个函数与
// protoNameFromZip，配一个最小 DOM 桩跑真实调用路径 —— 这样连带把
// 「模板字符串吃掉反斜杠导致函数坏掉」那类问题一起守住（如果产物里的函数
// 语法坏了，new Function 会直接抛，用例就红）。
import { describe, test, expect } from 'vitest';
import { renderPage } from '../../src/page.js';

function loadUploadUi() {
  const html = renderPage({});

  const cut = (from, pred) => {
    let depth = 0;
    for (let j = from; j < html.length; j++) {
      if (html[j] === '{') depth++;
      else if (html[j] === '}') { depth--; if (depth === 0) return j + 1; }
      if (pred && pred(j)) break;
    }
    return html.length;
  };

  const nameStart = html.indexOf('function protoNameFromZip');
  expect(nameStart).toBeGreaterThan(-1);
  const nameSrc = html.slice(html.lastIndexOf('var _EXT_ZIP', nameStart), cut(html.indexOf('{', nameStart)));

  const folderStart = html.indexOf('function setProtoFolder');
  expect(folderStart).toBeGreaterThan(-1);
  const folderSrc = html.slice(folderStart, cut(html.indexOf('{', folderStart)));

  const fileStart = html.indexOf('function setProtoFile');
  expect(fileStart).toBeGreaterThan(-1);
  const fileSrc = html.slice(fileStart, cut(html.indexOf('{', fileStart)));

  const els = {
    protoTitle: { value: '' },
    protoErr: { textContent: '' },
    protoUploadBtn: { disabled: true },
    protoFileInput: { value: '' },
  };
  const dropZone = { querySelector: () => ({ textContent: '' }) };

  const api = new Function(
    'document', 'protoDropZone', 'fmtSize', 'token', 'protoFileInput',
    'var pendingProtoFile = null, pendingProtoFolderFiles = null;'
      + nameSrc + folderSrc + fileSrc
      + '; return { setProtoFile, setProtoFolder, protoNameFromZip };',
  )(
    { getElementById: id => els[id] },
    dropZone,
    () => '1 MB',
    'tok',
    els.protoFileInput,
  );

  return { els, api };
}

describe('上传区的默认原型名称', () => {
  test('选 ZIP：名称回填为去掉 .zip 的文件名', () => {
    const { els, api } = loadUploadUi();
    els.protoTitle.value = '';
    api.setProtoFile({ name: 'AI博客原型.zip', size: 1024 });
    expect(els.protoTitle.value).toBe('AI博客原型');
  });

  test('选 ZIP：用户已手输的名称不被覆盖', () => {
    const { els, api } = loadUploadUi();
    els.protoTitle.value = '我自己的名字';
    api.setProtoFile({ name: '别的.zip', size: 1 });
    expect(els.protoTitle.value).toBe('我自己的名字');
  });

  test('选 ZIP：名称框只剩空格时仍然回填（原判据 !value 会漏）', () => {
    const { els, api } = loadUploadUi();
    els.protoTitle.value = '   ';
    api.setProtoFile({ name: 'demo.zip', size: 1 });
    expect(els.protoTitle.value).toBe('demo');
  });

  test('选文件夹：目录名同样清洗（去 .zip、去空白）', () => {
    const { els, api } = loadUploadUi();
    els.protoTitle.value = '';
    api.setProtoFolder({ 'index.html': 1 }, ' 项目原型 ', 10);
    expect(els.protoTitle.value).toBe('项目原型');
  });

  test('文件名清洗：只剩扩展名或点缀时不产生垃圾标题', () => {
    const { api } = loadUploadUi();
    expect(api.protoNameFromZip('.zip')).toBe('');
    expect(api.protoNameFromZip('. . .')).toBe('');
    expect(api.protoNameFromZip('my-site.ZIP')).toBe('my-site');
    expect(api.protoNameFromZip('  带空格  .zip')).toBe('带空格');
    expect(api.protoNameFromZip('无扩展名')).toBe('无扩展名');
  });
});
