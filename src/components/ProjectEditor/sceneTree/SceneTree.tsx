/**
 * 场景大纲（Outliner）组件 - 参考 Blender / Spline
 * 支持：搜索、多选（Ctrl/Shift+点击）、打组/解组、批量对齐与贴地、拖拽改层级/重排、双击聚焦、右键菜单
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Input, Tree, Tooltip, Dropdown } from 'antd';
import type { TreeDataNode, MenuProps, TreeProps } from 'antd';
import {
  SearchOutlined,
  FolderOutlined,
  FolderOpenOutlined,
  AppstoreOutlined,
  BulbOutlined,
  VideoCameraOutlined,
  BgColorsOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  PlusOutlined,
  AimOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LeftOutlined,
  CodeSandboxOutlined,
  GroupOutlined,
  UngroupOutlined,
  AlignCenterOutlined,
  VerticalAlignBottomOutlined,
  LockOutlined,
  UnlockOutlined,
  BorderOuterOutlined,
} from '@ant-design/icons';
import { SceneNode, SceneTreeProps } from './types';
import { PRIMITIVE_ASSETS, ASSEMBLY_ASSETS } from '@/services/primitiveFactory';
import './styles/SceneTree.scss';

const PROTECTED_IDS = new Set(['scene', 'ambient-light', 'directional-light']);

const SceneTree: React.FC<SceneTreeProps> = ({
  sceneData,
  selectedNodeId,
  selectedNodeIds = [],
  onNodeSelect,
  onNodeVisibilityChange,
  onNodeFocus,
  onNodeDuplicate,
  onNodeDelete,
  onNodeRename,
  onNodeLockToggle,
  onNodeIsolateToggle,
  isolatedNodeId,
  onAddBuiltinObject,
  onNodeDrop,
  onGroupSelected,
  onUngroupNode,
  onAlignSelected,
  onBatchDelete,
  onCollapsePanel,
}) => {
  const [searchValue, setSearchValue] = useState<string>('');
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>(['scene']);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>('');

  const effectiveSelectedKeys = useMemo(() => {
    if (selectedNodeIds.length > 0) return selectedNodeIds;
    return selectedNodeId ? [selectedNodeId] : [];
  }, [selectedNodeIds, selectedNodeId]);

  const multiSelectableCount = useMemo(
    () => effectiveSelectedKeys.filter((id) => !PROTECTED_IDS.has(id)).length,
    [effectiveSelectedKeys]
  );

  const collectAllKeys = useCallback((nodes: SceneNode[]): string[] => {
    const keys: string[] = [];
    const walk = (list: SceneNode[]) => {
      list.forEach((n) => {
        keys.push(n.id);
        if (n.children) walk(n.children);
      });
    };
    walk(nodes);
    return keys;
  }, []);

  const objectCount = useMemo(() => {
    const sceneRoot = sceneData?.[0];
    if (!sceneRoot?.children) return 0;
    return sceneRoot.children.filter((n) => n.type !== 'light' && n.type !== 'camera').length;
  }, [sceneData]);

  const isAllExpanded = useMemo(() => {
    const all = collectAllKeys(sceneData || []);
    return all.length > 0 && expandedKeys.length >= all.length;
  }, [sceneData, expandedKeys, collectAllKeys]);

  const toggleExpandAll = () => {
    if (isAllExpanded) {
      setExpandedKeys(['scene']);
    } else {
      setExpandedKeys(collectAllKeys(sceneData || []));
    }
  };

  const getNodeIcon = useCallback((node: SceneNode, expanded?: boolean): React.ReactNode => {
    switch (node.type) {
      case 'scene':
        return <CodeSandboxOutlined className="node-type-icon is-scene" />;
      case 'folder':
        return expanded ? (
          <FolderOpenOutlined className="node-type-icon is-group" />
        ) : (
          <FolderOutlined className="node-type-icon is-group" />
        );
      case 'mesh':
      case 'geometry':
        return <AppstoreOutlined className="node-type-icon is-mesh" />;
      case 'light':
        return <BulbOutlined className="node-type-icon is-light" />;
      case 'camera':
        return <VideoCameraOutlined className="node-type-icon is-camera" />;
      case 'material':
        return <BgColorsOutlined className="node-type-icon" />;
      default:
        return <AppstoreOutlined className="node-type-icon" />;
    }
  }, []);

  const commitRename = useCallback(
    (nodeId: string) => {
      const trimmed = editingName.trim();
      if (trimmed) {
        onNodeRename?.(nodeId, trimmed);
      }
      setEditingNodeId(null);
    },
    [editingName, onNodeRename]
  );

  const buildNodeContextMenu = useCallback(
    (node: SceneNode): MenuProps['items'] => {
      const isProtected = PROTECTED_IDS.has(node.id);
      const isTopUserObject = Boolean(node.objectId);
      const isGroupNode =
        isTopUserObject && (node.type === 'folder' || (node.children && node.children.length > 0));
      const items: MenuProps['items'] = [];

      if (node.type !== 'scene' && node.type !== 'light') {
        items.push({
          key: 'focus',
          icon: <AimOutlined />,
          label: '聚焦此对象 (F)',
          onClick: () => onNodeFocus?.(node.id),
        });
      }

      if (!isProtected) {
        items.push({
          key: 'rename',
          icon: <EditOutlined />,
          label: '重命名',
          onClick: () => {
            setEditingNodeId(node.id);
            setEditingName(node.name);
          },
        });
      }

      if (isTopUserObject) {
        items.push({
          key: 'duplicate',
          icon: <CopyOutlined />,
          label: '创建副本 (Ctrl+D)',
          onClick: () => onNodeDuplicate?.(node.id),
        });
      }

      if (multiSelectableCount >= 2 && onGroupSelected) {
        items.push({
          key: 'group',
          icon: <GroupOutlined />,
          label: `将所选 ${multiSelectableCount} 项打组 (Ctrl+G)`,
          onClick: () => onGroupSelected(),
        });
      }

      if (isGroupNode && onUngroupNode) {
        items.push({
          key: 'ungroup',
          icon: <UngroupOutlined />,
          label: '解组 (Ctrl+Shift+G)',
          onClick: () => onUngroupNode(node.id),
        });
      }

      if (node.type !== 'camera' && node.type !== 'scene') {
        items.push({
          key: 'toggle-vis',
          icon: node.visible !== false ? <EyeInvisibleOutlined /> : <EyeOutlined />,
          label: node.visible !== false ? '隐藏 (H)' : '显示 (H)',
          onClick: () => onNodeVisibilityChange?.(node.id, !(node.visible !== false)),
        });
      }

      if (isTopUserObject && !isProtected) {
        items.push({
          key: 'toggle-lock',
          icon: node.locked ? <UnlockOutlined /> : <LockOutlined />,
          label: node.locked ? '解锁（允许视口点选）' : '锁定（防误选）',
          onClick: () => onNodeLockToggle?.(node.id),
        });
        items.push({
          key: 'isolate',
          icon: <BorderOuterOutlined />,
          label: isolatedNodeId === node.id ? '退出孤立查看 (/)' : '孤立查看此对象 (/)',
          onClick: () => onNodeIsolateToggle?.(node.id),
        });
      }

      if (isTopUserObject && !isProtected) {
        items.push({ type: 'divider' });
        items.push({
          key: 'delete',
          icon: <DeleteOutlined />,
          label: '删除 (Delete)',
          danger: true,
          onClick: () => onNodeDelete?.(node.id),
        });
      }

      return items;
    },
    [
      multiSelectableCount,
      onNodeFocus,
      onNodeDuplicate,
      onGroupSelected,
      onUngroupNode,
      onNodeVisibilityChange,
      onNodeLockToggle,
      onNodeIsolateToggle,
      isolatedNodeId,
      onNodeDelete,
    ]
  );

  const convertToTreeData = useCallback(
    (nodes: SceneNode[]): TreeDataNode[] => {
      if (!nodes || !Array.isArray(nodes)) return [];
      return nodes.map((node) => {
        const isExpanded = expandedKeys.includes(node.id);
        const isEditing = editingNodeId === node.id;
        const isTopUserObject = Boolean(node.objectId);
        const isProtected = PROTECTED_IDS.has(node.id);
        const contextMenuItems = buildNodeContextMenu(node);

        const rowContent = (
          <div
            className="scene-tree-node"
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (node.type !== 'scene' && node.type !== 'light') {
                onNodeFocus?.(node.id);
              }
            }}
          >
            {isEditing ? (
              <Input
                size="small"
                className="scene-tree-node__rename"
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={() => commitRename(node.id)}
                onPressEnter={() => commitRename(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setEditingNodeId(null);
                  e.stopPropagation();
                }}
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            ) : (
              <span className="scene-tree-node__label" title={node.name}>
                {node.name}
              </span>
            )}

            <div className="scene-tree-node__actions">
              {isTopUserObject && !isProtected && (
                <Tooltip title="聚焦 (F)" mouseEnterDelay={0.4}>
                  <button
                    className="node-action-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNodeFocus?.(node.id);
                    }}
                  >
                    <AimOutlined />
                  </button>
                </Tooltip>
              )}

              {isTopUserObject && !isProtected && (
                <Tooltip title={node.locked ? '已锁定（点击解锁）' : '锁定对象（防误点）'} mouseEnterDelay={0.4}>
                  <button
                    className={`node-action-btn lock-btn ${node.locked ? 'is-locked' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onNodeLockToggle?.(node.id);
                    }}
                  >
                    {node.locked ? <LockOutlined /> : <UnlockOutlined />}
                  </button>
                </Tooltip>
              )}

              {node.type !== 'camera' && node.type !== 'scene' && (
                <Tooltip
                  title={node.visible !== false ? '隐藏 (H)' : '显示 (H)'}
                  mouseEnterDelay={0.4}
                >
                  <button
                    className={`node-action-btn visibility-btn ${
                      node.visible !== false ? 'visible' : 'hidden-state'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onNodeVisibilityChange?.(node.id, !(node.visible !== false));
                    }}
                  >
                    {node.visible !== false ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                  </button>
                </Tooltip>
              )}

              {isTopUserObject && !isProtected && (
                <Tooltip title="删除 (Del)" mouseEnterDelay={0.4}>
                  <button
                    className="node-action-btn danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNodeDelete?.(node.id);
                    }}
                  >
                    <DeleteOutlined />
                  </button>
                </Tooltip>
              )}
            </div>
          </div>
        );

        return {
          key: node.id,
          title:
            contextMenuItems && contextMenuItems.length > 0 ? (
              <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
                {rowContent}
              </Dropdown>
            ) : (
              rowContent
            ),
          icon: getNodeIcon(node, isExpanded),
          children: node.children ? convertToTreeData(node.children) : undefined,
          className: node.visible === false ? 'node-hidden' : '',
        };
      });
    },
    [
      expandedKeys,
      editingNodeId,
      editingName,
      buildNodeContextMenu,
      commitRename,
      getNodeIcon,
      onNodeFocus,
      onNodeVisibilityChange,
      onNodeLockToggle,
      onNodeDelete,
    ]
  );

  const filterTreeNodes = useCallback((nodes: SceneNode[], query: string): SceneNode[] => {
    if (!query.trim()) return nodes;
    const lower = query.trim().toLowerCase();
    const filterRec = (list: SceneNode[]): SceneNode[] =>
      list
        .map((node) => {
          const matchedChildren = node.children ? filterRec(node.children) : [];
          const selfMatch = node.name.toLowerCase().includes(lower);
          if (selfMatch || matchedChildren.length > 0) {
            return {
              ...node,
              children: matchedChildren.length > 0 ? matchedChildren : undefined,
            };
          }
          return null;
        })
        .filter(Boolean) as SceneNode[];
    return filterRec(nodes);
  }, []);

  const handleSearch = useCallback(
    (value: string) => {
      setSearchValue(value);
      if (value && sceneData) {
        setExpandedKeys(collectAllKeys(sceneData));
      }
    },
    [sceneData, collectAllKeys]
  );

  const handleDrop: TreeProps['onDrop'] = (info) => {
    const dragNodeId = String(info.dragNode.key);
    const targetNodeId = String(info.node.key);
    if (PROTECTED_IDS.has(dragNodeId)) return;
    const dropPos = info.node.pos.split('-');
    const dropPosition = info.dropPosition - Number(dropPos[dropPos.length - 1]);
    onNodeDrop?.({
      dragNodeId,
      targetNodeId,
      dropToGap: info.dropToGap,
      dropPosition,
    });
  };

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === 'h' &&
        selectedNodeId &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey
      ) {
        const target = event.target as HTMLElement;
        if (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable
        ) {
          return;
        }
        event.preventDefault();
        const findNode = (nodes: SceneNode[], id: string): SceneNode | null => {
          for (const node of nodes) {
            if (node.id === id) return node;
            if (node.children) {
              const found = findNode(node.children, id);
              if (found) return found;
            }
          }
          return null;
        };
        const selectedNode = findNode(sceneData || [], selectedNodeId);
        if (selectedNode && selectedNode.type !== 'scene') {
          onNodeVisibilityChange?.(selectedNodeId, !(selectedNode.visible !== false));
        }
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [selectedNodeId, sceneData, onNodeVisibilityChange]);

  const addMenuItems: MenuProps['items'] = [
    {
      type: 'group',
      label: '基础几何体',
      children: PRIMITIVE_ASSETS.map((a) => ({
        key: a.kind,
        label: a.name,
        onClick: () => onAddBuiltinObject?.(a.kind),
      })),
    },
    { type: 'divider' },
    {
      type: 'group',
      label: '组合道具',
      children: ASSEMBLY_ASSETS.map((a) => ({
        key: a.kind,
        label: a.name,
        onClick: () => onAddBuiltinObject?.(a.kind),
      })),
    },
  ];

  const filteredNodes = useMemo(
    () => filterTreeNodes(sceneData || [], searchValue),
    [sceneData, searchValue, filterTreeNodes]
  );
  const treeData = useMemo(
    () => convertToTreeData(filteredNodes),
    [filteredNodes, convertToTreeData]
  );

  return (
    <aside className="scene-tree">
      <div className="scene-tree__top">
        <div className="scene-tree__title-row">
          <span className="scene-tree__title">场景大纲</span>
          <span className="scene-tree__count tabular-nums">{objectCount}</span>
        </div>
        <div className="scene-tree__top-actions">
          {onAddBuiltinObject && (
            <Dropdown menu={{ items: addMenuItems }} trigger={['click']} placement="bottomRight">
              <Tooltip title="快速添加 3D 对象">
                <button className="outliner-tool-btn" aria-label="添加对象">
                  <PlusOutlined />
                </button>
              </Tooltip>
            </Dropdown>
          )}
          <Tooltip title={isAllExpanded ? '收起节点' : '展开全部'}>
            <button
              className="outliner-tool-btn"
              onClick={toggleExpandAll}
              aria-label="展开或收起"
            >
              {isAllExpanded ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />}
            </button>
          </Tooltip>
          {onCollapsePanel && (
            <Tooltip title="收起大纲面板">
              <button
                className="outliner-tool-btn"
                onClick={onCollapsePanel}
                aria-label="收起大纲面板"
              >
                <LeftOutlined />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      <div className="scene-tree__search">
        <Input
          size="small"
          placeholder="搜索层级（Ctrl+点击多选）"
          prefix={<SearchOutlined />}
          value={searchValue}
          onChange={(e) => handleSearch(e.target.value)}
          allowClear
        />
      </div>

      {/* 多选快捷操作条 */}
      {multiSelectableCount >= 2 && (
        <div className="scene-tree__multi-bar">
          <span className="multi-count tabular-nums">已选 {multiSelectableCount} 项</span>
          <div className="multi-actions">
            <Tooltip title="打组 (Ctrl+G)">
              <button className="outliner-tool-btn" onClick={() => onGroupSelected?.()}>
                <GroupOutlined />
              </button>
            </Tooltip>
            <Tooltip title="X 轴居中对齐">
              <button className="outliner-tool-btn" onClick={() => onAlignSelected?.('center-x')}>
                <AlignCenterOutlined />
              </button>
            </Tooltip>
            <Tooltip title="全部贴地 (Y=0)">
              <button className="outliner-tool-btn" onClick={() => onAlignSelected?.('ground-y')}>
                <VerticalAlignBottomOutlined />
              </button>
            </Tooltip>
            <Tooltip title="批量删除">
              <button className="outliner-tool-btn danger" onClick={() => onBatchDelete?.()}>
                <DeleteOutlined />
              </button>
            </Tooltip>
          </div>
        </div>
      )}

      <div className="scene-tree__content">
        <Tree
          blockNode
          showIcon
          multiple
          draggable={{ icon: false }}
          expandedKeys={expandedKeys}
          selectedKeys={effectiveSelectedKeys}
          treeData={treeData}
          onExpand={(keys) => setExpandedKeys(keys)}
          onDrop={handleDrop}
          onSelect={(_keys, info) => {
            const nodeId = String(info.node.key);
            const isMulti = Boolean(
              info.nativeEvent &&
                ((info.nativeEvent as MouseEvent).ctrlKey ||
                  (info.nativeEvent as MouseEvent).metaKey ||
                  (info.nativeEvent as MouseEvent).shiftKey)
            );
            onNodeSelect?.(nodeId, isMulti);
          }}
        />
      </div>
    </aside>
  );
};

export default SceneTree;
