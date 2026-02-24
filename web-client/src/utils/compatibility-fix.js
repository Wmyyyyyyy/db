/**
 * 浏览器兼容性修复脚本
 * 解决 Symbol.toStringTag 和 DataView 相关问题
 */

// 修复 Symbol.toStringTag 问题
(function() {
  'use strict';

  if (typeof Symbol !== 'undefined' && Symbol.toStringTag) {
    try {
      // 保护 DataView 的 Symbol.toStringTag 属性
      if (typeof DataView !== 'undefined' && DataView.prototype) {
        // 检查是否已经存在 getter
        const descriptor = Object.getOwnPropertyDescriptor(DataView.prototype, Symbol.toStringTag);
        if (!descriptor || !descriptor.get) {
          // 如果不存在 getter，安全地定义它
          Object.defineProperty(DataView.prototype, Symbol.toStringTag, {
            value: 'DataView',
            writable: false,
            enumerable: false,
            configurable: true
          });
        }
      }

      // 对其他可能受影响的类型也做类似处理
      const typesToFix = [
        'ArrayBuffer',
        'Int8Array',
        'Uint8Array',
        'Uint8ClampedArray',
        'Int16Array',
        'Uint16Array',
        'Int32Array',
        'Uint32Array',
        'Float32Array',
        'Float64Array',
        'BigInt64Array',
        'BigUint64Array'
      ];

      typesToFix.forEach(typeName => {
        try {
          const TypeConstructor = window[typeName];
          if (TypeConstructor && TypeConstructor.prototype) {
            const descriptor = Object.getOwnPropertyDescriptor(TypeConstructor.prototype, Symbol.toStringTag);
            if (!descriptor || !descriptor.get) {
              Object.defineProperty(TypeConstructor.prototype, Symbol.toStringTag, {
                value: typeName,
                writable: false,
                enumerable: false,
                configurable: true
              });
            }
          }
        } catch (e) {
          // 忽略无法修复的类型
          console.debug(`Could not fix Symbol.toStringTag for ${typeName}`, e);
        }
      });
    } catch (e) {
      console.warn('Could not apply Symbol.toStringTag compatibility fixes', e);
    }
  }

  // 注意：不要重写 Object.defineProperty。
  // 部分依赖（如 lodash-es）会校验其是否原生实现，重写会导致运行时错误。

  // 针对 DataView 的额外保护
  if (typeof DataView !== 'undefined') {
    try {
      // 创建一个 DataView 包装器来捕获潜在的错误
      const originalDataView = DataView;
      window.DataView = function(...args) {
        try {
          return new originalDataView(...args);
        } catch (e) {
          console.error('Error creating DataView:', e);
          throw e;
        }
      };
      Object.assign(window.DataView, originalDataView); // 保留静态属性和方法
    } catch (e) {
      console.warn('Could not wrap DataView constructor', e);
    }
  }

  // 针对 ArrayBuffers 的额外安全措施
  if (typeof ArrayBuffer !== 'undefined') {
    try {
      // 保护 ArrayBuffer 的 Symbol.toStringTag
      const bufferProtoDesc = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, Symbol.toStringTag);
      if (!bufferProtoDesc || !bufferProtoDesc.get) {
        Object.defineProperty(ArrayBuffer.prototype, Symbol.toStringTag, {
          value: 'ArrayBuffer',
          writable: false,
          enumerable: false,
          configurable: true
        });
      }
    } catch (e) {
      console.warn('Could not protect ArrayBuffer Symbol.toStringTag', e);
    }
  }
})();
