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

  // 防止对只读对象的意外修改
  if (typeof Object.defineProperty === 'function') {
    try {
      // 创建一个安全的 Object.defineProperty 包装器
      const originalDefineProperty = Object.defineProperty;
      Object.defineProperty = function(obj, prop, descriptor) {
        try {
          // 检查是否尝试修改只读属性
          if (obj && typeof obj === 'object' && prop === Symbol.toStringTag) {
            // 检查目标对象是否是内置类型实例
            const isBuiltInInstance = obj.constructor && obj.constructor.name && [
              'DataView', 'ArrayBuffer', 'TypedArray'
            ].some(builtIn => obj.constructor.name.includes(builtIn));
            
            if (isBuiltInInstance) {
              // 如果是内置类型实例且已有 Symbol.toStringTag，拒绝修改
              const existingDescriptor = Object.getOwnPropertyDescriptor(obj, Symbol.toStringTag);
              if (existingDescriptor && !existingDescriptor.writable) {
                console.warn('Blocked attempt to modify read-only Symbol.toStringTag property');
                return obj;
              }
            }
          }
          
          return originalDefineProperty.call(this, obj, prop, descriptor);
        } catch (e) {
          // 如果原生方法失败，记录错误但不抛出
          console.warn('Object.defineProperty failed', e);
          return obj;
        }
      };
    } catch (e) {
      console.warn('Could not wrap Object.defineProperty', e);
    }
  }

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