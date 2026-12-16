/**
 * AI 自然语言场景助手引擎（AI Scene Co-pilot）
 * 双引擎设计：
 * 1. 内置离线自然语言解析引擎（零 API Key 开箱即用，支持中英文复合场景指令）
 * 2. 可选接入任意 OpenAI 兼容大模型 API（密钥仅存本地浏览器 localStorage）
 */

import type { BuiltinAssetKind } from './primitiveFactory';
import type { HdriPresetId } from './hdriPresets';
import type { ProceduralTextureId } from './proceduralTextures';
import type { SceneLightKind } from './interactionEngine';
import type { ShadingMode } from '@/components/ProjectEditor/viewport/components/ViewportEnhancements';

export type AiSceneAction =
  | { type: 'add_object'; kind: BuiltinAssetKind; count?: number }
  | { type: 'add_text'; text: string }
  | { type: 'add_light'; kind: SceneLightKind }
  | { type: 'apply_material'; presetId: string }
  | { type: 'apply_texture'; textureId: ProceduralTextureId }
  | { type: 'set_hdri'; presetId: HdriPresetId }
  | { type: 'set_shading'; mode: ShadingMode }
  | { type: 'set_reflective_floor'; enabled: boolean }
  | { type: 'set_contact_shadows'; enabled: boolean }
  | { type: 'array_selected'; mode: 'linear' | 'radial' | 'scatter'; count: number }
  | { type: 'add_interaction'; presetId: 'hover-float' | 'click-spin' | 'click-open-lid' | 'click-zoom' }
  | { type: 'add_turntable' }
  | { type: 'toggle_preview'; enabled: boolean };

export interface AiLlmConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
}

const LLM_STORAGE_KEY = 'cerebro3d_ai_copilot_cfg_v1';

export function loadAiLlmConfig(): AiLlmConfig {
  try {
    const raw = localStorage.getItem(LLM_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    enabled: false,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
  };
}

export function saveAiLlmConfig(cfg: AiLlmConfig): void {
  try {
    localStorage.setItem(LLM_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export const AI_PROMPT_SUGGESTIONS: string[] = [
  '搭一个摄影棚展台，加一个环结并应用拉丝黄铜，开启镜面反射展台',
  '把当前物体改成真水晶玻璃，并开启悬停轻浮交互',
  '创建 3D 文字「Cerebro」，加一盏暖色聚光灯并切换赛博霓虹环境',
  '应用爵士白大理石纹理，并环形阵列 6 个',
  '给当前物体添加胡桃木纹并创建 360° 展示旋转动画',
  '切换到纯白素模模式检查布光与接触阴影',
];

/**
 * 离线自然语言场景指令解析器（零延迟、免密钥、支持多意图复合指令）
 */
export function parseNaturalLanguageLocally(prompt: string): {
  actions: AiSceneAction[];
  summary: string;
} {
  const text = prompt.trim();
  const lower = text.toLowerCase();
  const actions: AiSceneAction[] = [];

  // 1. 识别 3D 文字创建
  const textMatch = text.match(/(?:文字|立体字|text)[\s:：「『"']*([A-Za-z0-9\u4e00-\u9fa5 _-]{1,18})[」』"']*/i);
  if (textMatch && textMatch[1] && /(?:创建|生成|添加|加个|加一个|make|create|add)/i.test(text)) {
    const cleanText = textMatch[1].replace(/^(为|叫|是)/, '').trim();
    if (cleanText) {
      actions.push({ type: 'add_text', text: cleanText });
    }
  }

  // 2. 识别添加基础体与组合道具
  const countMatch = text.match(/(\d+)\s*个/);
  const explicitCount = countMatch ? Math.max(1, Math.min(12, parseInt(countMatch[1], 10))) : 1;

  const objectKeywords: [RegExp, BuiltinAssetKind][] = [
    [/(展台|底座|pedestal)/i, 'studio-pedestal'],
    [/(拱门|arch)/i, 'bauhaus-arch'],
    [/(台灯|lamp)/i, 'studio-lamp'],
    [/(材质球|展示器|orb)/i, 'pbr-orb'],
    [/(环结|雕塑|扭结|torusknot|knot)/i, 'torusKnot'],
    [/(圆环|甜甜圈|torus)/i, 'torus'],
    [/(球体|圆球|球|sphere)/i, 'sphere'],
    [/(立方体|方块|盒子|box|cube)/i, 'box'],
    [/(圆柱|柱子|cylinder)/i, 'cylinder'],
    [/(圆锥|锥体|cone)/i, 'cone'],
    [/(胶囊|capsule)/i, 'capsule'],
    [/(多面体|十二面体|dodecahedron)/i, 'dodecahedron'],
  ];

  const isCreating = /(添加|加|创建|新建|搭|放|生成|add|create|spawn|build)/i.test(text);
  const isArrayIntent = /(阵列|排成|环形|散布|围成|array|radial|scatter)/i.test(text);

  if (isCreating) {
    objectKeywords.forEach(([re, kind]) => {
      if (re.test(text)) {
        // 如果同时提到了「阵列」，只先创建 1 个，再由阵列动作批量生成
        actions.push({
          type: 'add_object',
          kind,
          count: isArrayIntent ? 1 : explicitCount,
        });
      }
    });
  }

  // 3. 识别独立光源添加
  if (/(聚光灯|spotlight|spot)/i.test(text) && isCreating) {
    actions.push({ type: 'add_light', kind: 'spot' });
  } else if (/(柔光箱|柔光板|softbox)/i.test(text) && isCreating) {
    actions.push({ type: 'add_light', kind: 'softbox' });
  } else if (/(点光源|暖光|冷光|轮廓光|补光|point\s*light|加.*灯)/i.test(text)) {
    actions.push({ type: 'add_light', kind: 'point' });
  }

  // 4. 识别材质预设
  const matKeywords: [RegExp, string][] = [
    [/(真水晶|水晶玻璃|折射玻璃|crystal|glass)/i, 'crystal-glass'],
    [/(磨砂玻璃|frosted)/i, 'frosted-glass'],
    [/(车漆|清漆红|法拉利红|car\s*paint|crimson)/i, 'car-paint-crimson'],
    [/(天鹅绒|丝绒|绒面|velvet)/i, 'velvet-indigo'],
    [/(黄铜|拉丝金|金色|香槟金|gold|brass)/i, 'brushed-gold'],
    [/(阳极铝|银色金属|不锈钢金属|aluminum|silver)/i, 'anodized-aluminum'],
    [/(黑曜石|钢琴黑|曜石黑|obsidian)/i, 'obsidian'],
    [/(白瓷|陶瓷白|釉面|ceramic)/i, 'ceramic-white'],
    [/(钴蓝|蓝色|cobalt)/i, 'studio-cobalt'],
    [/(赤陶|红褐|terracotta)/i, 'warm-terracotta'],
    [/(自发光|灯体|发光|emissive)/i, 'emissive-core'],
  ];
  for (const [re, presetId] of matKeywords) {
    if (re.test(text)) {
      actions.push({ type: 'apply_material', presetId });
      break;
    }
  }

  // 5. 识别程序化纹理
  const texKeywords: [RegExp, ProceduralTextureId][] = [
    [/(胡桃木|木纹|木头|wood)/i, 'walnut-wood'],
    [/(大理石|石材|marble)/i, 'carrara-marble'],
    [/(碳纤维|carbon)/i, 'carbon-fiber'],
    [/(拉丝不锈钢|拉丝纹理|brushed)/i, 'brushed-metal'],
    [/(水磨石|terrazzo)/i, 'terrazzo'],
    [/(方砖|瓷砖|网格砖|tile)/i, 'ceramic-grid'],
  ];
  for (const [re, textureId] of texKeywords) {
    if (re.test(text)) {
      actions.push({ type: 'apply_texture', textureId });
      break;
    }
  }

  // 6. 识别 HDRI 环境
  if (/(霓虹|赛博|neon|cyber)/i.test(text)) {
    actions.push({ type: 'set_hdri', presetId: 'neon-studio' });
  } else if (/(暖色展厅|暖调|showroom|warm)/i.test(text)) {
    actions.push({ type: 'set_hdri', presetId: 'showroom-warm' });
  } else if (/(自然天光|日光|晴天|daylight|sky)/i.test(text)) {
    actions.push({ type: 'set_hdri', presetId: 'daylight-sky' });
  } else if (/(柔光棚拍|摄影棚环境|studio-soft)/i.test(text)) {
    actions.push({ type: 'set_hdri', presetId: 'studio-soft' });
  }

  // 7. 识别着色诊断模式
  if (/(素模|白模|clay)/i.test(lower)) {
    actions.push({ type: 'set_shading', mode: 'clay' });
  } else if (/(线框|wireframe)/i.test(lower)) {
    actions.push({ type: 'set_shading', mode: 'wireframe' });
  } else if (/(法线视图|法线模式|normal)/i.test(lower)) {
    actions.push({ type: 'set_shading', mode: 'normals' });
  } else if (/(uv\s*棋盘|棋盘格|checker)/i.test(lower)) {
    actions.push({ type: 'set_shading', mode: 'uv' });
  } else if (/(pbr\s*实景|恢复实景|还原材质)/i.test(lower)) {
    actions.push({ type: 'set_shading', mode: 'pbr' });
  }

  // 8. 识别棚拍地面效果
  if (/(镜面|反射展台|反射地面|reflector|mirror)/i.test(text)) {
    const turnOff = /(关闭|取消|隐藏|disable|off)/i.test(text);
    actions.push({ type: 'set_reflective_floor', enabled: !turnOff });
  }
  if (/(接触阴影|contact\s*shadow)/i.test(text)) {
    const turnOff = /(关闭|取消|disable|off)/i.test(text);
    actions.push({ type: 'set_contact_shadows', enabled: !turnOff });
  }

  // 9. 识别阵列 / 散布
  if (isArrayIntent) {
    const arrCount = countMatch ? Math.max(2, Math.min(24, parseInt(countMatch[1], 10))) : 6;
    const mode = /(环形|圆形|围成|radial)/i.test(text)
      ? 'radial'
      : /(散布|随机|scatter)/i.test(text)
      ? 'scatter'
      : 'linear';
    actions.push({ type: 'array_selected', mode, count: arrCount });
  }

  // 10. 识别交互态与动画
  if (/(悬停|hover|轻浮)/i.test(text)) {
    actions.push({ type: 'add_interaction', presetId: 'hover-float' });
  } else if (/(弹开|升起|开盖|open)/i.test(text)) {
    actions.push({ type: 'add_interaction', presetId: 'click-open-lid' });
  } else if (/(点击放大|放大聚焦|zoom)/i.test(text)) {
    actions.push({ type: 'add_interaction', presetId: 'click-zoom' });
  } else if (/(点击旋转|点.*转)/i.test(text)) {
    actions.push({ type: 'add_interaction', presetId: 'click-spin' });
  }

  if (/(360|转盘|旋转动画|自转|turntable)/i.test(text)) {
    actions.push({ type: 'add_turntable' });
  }

  if (/(进入预览|交互预览|preview\s*mode)/i.test(text)) {
    actions.push({ type: 'toggle_preview', enabled: true });
  }

  const summary =
    actions.length > 0
      ? `已解析为 ${actions.length} 条场景执行指令`
      : '未识别到具体场景操作，请尝试包含对象名称、材质（如水晶玻璃/黄铜/胡桃木）、灯光、阵列或着色模式等关键词。';

  return { actions, summary };
}

/**
 * 统一入口：若用户配置了自定义 OpenAI 兼容 API 则优先调用 LLM，否则直接走离线引擎
 */
export async function resolveAiSceneActions(
  prompt: string,
  llmConfig: AiLlmConfig
): Promise<{ actions: AiSceneAction[]; summary: string; engine: 'local' | 'llm' }> {
  if (llmConfig.enabled && llmConfig.apiKey.trim() && llmConfig.baseUrl.trim()) {
    try {
      const endpoint = `${llmConfig.baseUrl.replace(/\/$/, '')}/chat/completions`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${llmConfig.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: llmConfig.model || 'gpt-4o-mini',
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'You are Cerebro3D scene assistant. Return ONLY valid JSON: {"summary":"...","actions":[...]}. Allowed action types: add_object(kind:box|sphere|cylinder|cone|torus|torusKnot|capsule|dodecahedron|studio-pedestal|bauhaus-arch|studio-lamp|pbr-orb,count), add_text(text), add_light(kind:point|spot|directional|softbox), apply_material(presetId:matte-clay|anodized-aluminum|brushed-gold|obsidian|ceramic-white|frosted-glass|studio-cobalt|warm-terracotta|emissive-core|car-paint-crimson|crystal-glass|velvet-indigo), apply_texture(textureId:walnut-wood|carrara-marble|carbon-fiber|brushed-metal|terrazzo|ceramic-grid), set_hdri(presetId:studio-soft|showroom-warm|neon-studio|daylight-sky), set_shading(mode:pbr|clay|wireframe|normals|uv), set_reflective_floor(enabled), set_contact_shadows(enabled), array_selected(mode:linear|radial|scatter,count), add_interaction(presetId:hover-float|click-spin|click-open-lid|click-zoom), add_turntable, toggle_preview(enabled).',
            },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const content: string = json?.choices?.[0]?.message?.content || '';
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed.actions) && parsed.actions.length > 0) {
            return {
              actions: parsed.actions,
              summary: parsed.summary || `LLM 已规划 ${parsed.actions.length} 条场景动作`,
              engine: 'llm',
            };
          }
        }
      }
    } catch {
      // 自动回退到离线引擎
    }
  }

  const local = parseNaturalLanguageLocally(prompt);
  return { ...local, engine: 'local' };
}
