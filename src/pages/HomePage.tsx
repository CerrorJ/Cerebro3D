import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Input,
  Button,
  Modal,
  Select,
  Dropdown,
  Switch,
  InputNumber,
  App as AntdApp,
  Tooltip,
  Empty,
  Popconfirm,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  FolderOutlined,
  AppstoreOutlined,
  BlockOutlined,
  SettingOutlined,
  MoreOutlined,
  EditOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  UploadOutlined,
  ClockCircleOutlined,
  AppstoreAddOutlined,
  UnorderedListOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { BrandLogo } from '@/components/common/BrandLogo';
import {
  loadProjects,
  createProject,
  renameProject,
  duplicateProjectAsync,
  deleteProject,
  loadPreferences,
  savePreferences,
  formatRelativeTime,
  type StudioProject,
  type StudioPreferences,
} from '@/services/projectStorage';
import { STUDIO_TEMPLATES, type TemplateId } from '@/services/sceneTemplates';
import {
  PRIMITIVE_ASSETS,
  ASSEMBLY_ASSETS,
  MATERIAL_PRESETS,
  type BuiltinAssetKind,
} from '@/services/primitiveFactory';
import {
  exportSceneToJSON,
  buildPortableSnapshotFromStored,
  unpackPortableSnapshotToProject,
} from '@/services/sceneExporter';
import { TemplatePreviewArt } from '@/components/homePage/TemplatePreviewArt';
import {
  renderTemplateThumbnails,
  renderGlbTemplateThumbnailsAsync,
  renderThumbnailsForTab,
} from '@/services/assetThumbnailRenderer';
import './styles/HomePage.scss';

type NavTab = 'projects' | 'templates' | 'assets' | 'settings';
type ViewMode = 'grid' | 'list';
type TemplateFilter =
  | '全部'
  | '场景大模型'
  | '官方精选'
  | '社区热门'
  | '产品展示'
  | '赛博与氛围'
  | '空间与创意'
  | '材质实验';

const TEMPLATE_FILTERS: TemplateFilter[] = [
  '全部',
  '场景大模型',
  '官方精选',
  '社区热门',
  '产品展示',
  '赛博与氛围',
  '空间与创意',
  '材质实验',
];

function mapTemplateCategory(
  cat: (typeof STUDIO_TEMPLATES)[number]['category']
): StudioProject['category'] {
  if (cat === '产品展示' || cat === '材质实验' || cat === '空间构筑') return cat;
  if (cat === '场景大模型') return '模型审阅';
  if (cat === '空间与创意') return '空间构筑';
  if (cat === '赛博与氛围') return '产品展示';
  return '自定义';
}

const CATEGORY_FILTERS = ['全部', '产品展示', '材质实验', '空间构筑', '模型审阅', '自定义'] as const;

const SHORTCUT_GROUPS = [
  {
    title: '视口变换',
    items: [
      { keys: ['Q'], desc: '选择模式（隐藏变换轴）' },
      { keys: ['W'], desc: '移动工具（Translate）' },
      { keys: ['E'], desc: '旋转工具（Rotate）' },
      { keys: ['R'], desc: '缩放工具（Scale）' },
      { keys: ['X'], desc: '切换世界 / 本地坐标系' },
      { keys: ['G'], desc: '切换地面网格显示' },
    ],
  },
  {
    title: '相机导航',
    items: [
      { keys: ['F'], desc: '聚焦选中物体 / 缩放适配全部' },
      { keys: ['Home'], desc: '重置默认透视视角' },
      { keys: ['1'], desc: '前视图（Front）' },
      { keys: ['3'], desc: '右视图（Right）' },
      { keys: ['7'], desc: '顶视图（Top）' },
      { keys: ['0'], desc: '透视视图（Perspective）' },
    ],
  },
  {
    title: '场景与历史编辑',
    items: [
      { keys: ['Ctrl', 'K'], desc: '打开全局命令面板（搜索功能与创建资产）' },
      { keys: ['Ctrl', 'Z'], desc: '撤销上一步操作' },
      { keys: ['Ctrl', 'Y'], desc: '重做操作' },
      { keys: ['Ctrl', 'D'], desc: '复制当前选中对象' },
      { keys: ['Ctrl', 'G'], desc: '将多选对象打组（Group）' },
      { keys: ['Ctrl', 'Shift', 'G'], desc: '解散当前选中编组' },
      { keys: ['Ctrl', 'S'], desc: '保存项目快照（含 IndexedDB 模型）与封面' },
      { keys: ['/'], desc: '孤立查看当前选中对象（Solo / Isolate）' },
      { keys: ['H'], desc: '隐藏 / 显示当前选中对象' },
      { keys: ['Delete'], desc: '删除当前选中对象' },
    ],
  },
];

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { message, modal } = AntdApp.useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeNav, setActiveNav] = useState<NavTab>('projects');
  const [projects, setProjects] = useState<StudioProject[]>(() => loadProjects());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('全部');
  const [templateFilter, setTemplateFilter] = useState<TemplateFilter>('全部');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [preferences, setPreferences] = useState<StudioPreferences>(() => loadPreferences());
  const [templateThumbs, setTemplateThumbs] = useState<Record<string, string>>({});
  const [assetThumbs, setAssetThumbs] = useState<Record<string, string>>({});

  // 离屏生成所有官方、社区与 GLB 场景大模型的真实 3D WebGL 16:9 封面图
  useEffect(() => {
    let active = true;
    const raf = requestAnimationFrame(() => {
      const rendered = renderTemplateThumbnails();
      if (active) setTemplateThumbs((prev) => ({ ...prev, ...rendered }));

      // 异步逐个渲染 GLB 大模型封面（微缩东京 / 法拉利 / 战损头盔 / 动画机器人）
      renderGlbTemplateThumbnailsAsync((id, url) => {
        if (active) {
          setTemplateThumbs((prev) => ({ ...prev, [id]: url }));
        }
      });
    });
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, []);

  // 切到预设资产库时，同步生成真实 3D 资产与物理材质球缩略图
  useEffect(() => {
    if (activeNav !== 'assets') return;
    const raf = requestAnimationFrame(() => {
      const prim = renderThumbnailsForTab('primitives');
      const assem = renderThumbnailsForTab('assemblies');
      const mats = renderThumbnailsForTab('materials');
      setAssetThumbs((prev) => ({ ...prev, ...prim, ...assem, ...mats }));
    });
    return () => cancelAnimationFrame(raf);
  }, [activeNav]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STUDIO_TEMPLATES.filter((tpl) => {
      const matchFilter =
        templateFilter === '全部' ||
        (templateFilter === '官方精选' && tpl.source === 'official') ||
        (templateFilter === '社区热门' && tpl.source === 'community') ||
        tpl.category === templateFilter;
      const matchQuery =
        !q ||
        tpl.name.toLowerCase().includes(q) ||
        tpl.subtitle.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.author.toLowerCase().includes(q) ||
        tpl.tags.some((t) => t.toLowerCase().includes(q));
      return matchFilter && matchQuery;
    });
  }, [templateFilter, searchQuery]);

  // 首页“快速开始”精选 4 套高视觉代表案例（含官方 GLB 大场景 + 社区热门）
  const quickShowcaseTemplates = useMemo(() => {
    const featuredIds: TemplateId[] = [
      'littlest-tokyo-world',
      'ferrari-gt-showroom',
      'scifi-damaged-helmet',
      'cyber-neon-shrine',
    ];
    return featuredIds
      .map((id) => STUDIO_TEMPLATES.find((t) => t.id === id))
      .filter((t): t is (typeof STUDIO_TEMPLATES)[number] => Boolean(t));
  }, []);

  // 新建项目弹窗
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState<StudioProject['category']>('产品展示');
  const [newTemplateId, setNewTemplateId] = useState<TemplateId>('studio-stage');

  // 重命名弹窗
  const [renamingProject, setRenamingProject] = useState<StudioProject | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchCategory = categoryFilter === '全部' || p.category === categoryFilter;
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [projects, searchQuery, categoryFilter]);

  const openProject = (project: StudioProject, extraState?: Record<string, any>) => {
    navigate(`/project/${project.id}`, {
      state: {
        projectId: project.id,
        projectTitle: project.title,
        templateId: project.templateId,
        ...extraState,
      },
    });
  };

  const handleQuickCreateFromTemplate = (templateId: TemplateId, presetAsset?: BuiltinAssetKind) => {
    const tpl = STUDIO_TEMPLATES.find((t) => t.id === templateId) || STUDIO_TEMPLATES[0];
    try {
      const created = createProject({
        title: presetAsset ? `资产测试 · ${presetAsset}` : `${tpl.name}`,
        description: tpl.description,
        category: mapTemplateCategory(tpl.category),
        templateId,
        objectCount: tpl.objects.length + (tpl.externalModels?.length || 0) + (presetAsset ? 1 : 0),
      });
      setProjects(loadProjects());
      openProject(created, presetAsset ? { initialAsset: presetAsset } : undefined);
    } catch (err) {
      message.error(err instanceof Error ? err.message : '创建项目失败，存储空间可能已满');
    }
  };

  const handleCreateSubmit = () => {
    const tpl = STUDIO_TEMPLATES.find((t) => t.id === newTemplateId) || STUDIO_TEMPLATES[0];
    try {
      const created = createProject({
        title: newTitle.trim() || `${tpl.name} ${projects.length + 1}`,
        description: newDescription.trim() || tpl.description,
        category: newCategory,
        templateId: newTemplateId,
        objectCount: tpl.objects.length + (tpl.externalModels?.length || 0),
      });
      setProjects(loadProjects());
      setCreateModalOpen(false);
      setNewTitle('');
      setNewDescription('');
      openProject(created);
    } catch (err) {
      message.error(err instanceof Error ? err.message : '创建项目失败，存储空间可能已满');
    }
  };

  const handleRenameConfirm = () => {
    if (!renamingProject) return;
    const res = renameProject(renamingProject.id, renameValue);
    if (!res.ok) {
      message.error(res.error || '重命名失败');
      return;
    }
    setProjects(loadProjects());
    setRenamingProject(null);
    message.success('项目已重命名');
  };

  const handleDuplicate = async (project: StudioProject) => {
    const hide = message.loading(`正在复制项目及关联模型资产...`, 0);
    try {
      const res = await duplicateProjectAsync(project.id);
      if (!res.ok) {
        message.error(res.error || '复制项目失败');
        return;
      }
      setProjects(loadProjects());
      message.success(`已创建独立副本「${project.title} 副本」`);
    } finally {
      hide();
    }
  };

  const handleDelete = (project: StudioProject) => {
    const res = deleteProject(project.id);
    if (!res.ok) {
      message.error(res.error || '删除项目失败，项目与模型资产均已保留');
      return;
    }
    setProjects(res.data || loadProjects());
    message.success(`已删除项目「${project.title}」`);
  };

  const handleExportProjectJSON = async (project: StudioProject) => {
    if (!project.snapshot) {
      message.info('该项目尚未保存快照，请先进入编辑器按 Ctrl+S 保存');
      return;
    }
    const hide = message.loading('正在打包项目快照与内嵌 3D 资产...', 0);
    try {
      const portable = await buildPortableSnapshotFromStored(project.snapshot);
      exportSceneToJSON(portable, project.title);
      message.success(`已导出完整可迁移快照 ${project.title}.cerebro.json`);
    } catch (err) {
      message.error(err instanceof Error ? err.message : '导出快照失败');
    } finally {
      hide();
    }
  };

  const handleImportJSONFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const hide = message.loading('正在解析快照并还原内嵌 3D 资产...', 0);
      try {
        const snapshot = JSON.parse(String(reader.result));
        if (!snapshot || !Array.isArray(snapshot.objects)) {
          throw new Error('无效的 Cerebro3D 项目文件');
        }
        const title = file.name.replace(/\.cerebro\.json$/i, '').replace(/\.json$/i, '');
        const newProjectId = `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const unpackedSnapshot = await unpackPortableSnapshotToProject(newProjectId, snapshot);
        const created = createProject({
          id: newProjectId,
          title,
          description: '从本地 .cerebro.json 快照完整导入',
          category: '自定义',
          templateId: 'blank',
          objectCount: unpackedSnapshot.objects.length,
          snapshot: unpackedSnapshot,
        });
        setProjects(loadProjects());
        message.success(`已完整导入项目「${created.title}」`);
        openProject(created);
      } catch (err) {
        message.error(err instanceof Error ? err.message : '导入失败');
      } finally {
        hide();
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handlePreferenceChange = <K extends keyof StudioPreferences>(
    key: K,
    value: StudioPreferences[K]
  ) => {
    const next = savePreferences({ [key]: value });
    setPreferences(next);
    message.success('偏好设置已保存');
  };

  const buildCardMenu = (project: StudioProject): MenuProps['items'] => [
    {
      key: 'open',
      label: '打开编辑器',
      icon: <RightOutlined />,
      onClick: ({ domEvent }) => {
        domEvent.stopPropagation();
        openProject(project);
      },
    },
    {
      key: 'rename',
      label: '重命名',
      icon: <EditOutlined />,
      onClick: ({ domEvent }) => {
        domEvent.stopPropagation();
        setRenamingProject(project);
        setRenameValue(project.title);
      },
    },
    {
      key: 'duplicate',
      label: '创建副本',
      icon: <CopyOutlined />,
      onClick: ({ domEvent }) => {
        domEvent.stopPropagation();
        handleDuplicate(project);
      },
    },
    {
      key: 'export',
      label: '导出快照 JSON',
      icon: <DownloadOutlined />,
      onClick: ({ domEvent }) => {
        domEvent.stopPropagation();
        handleExportProjectJSON(project);
      },
    },
    { type: 'divider' },
    {
      key: 'delete',
      label: '删除项目',
      icon: <DeleteOutlined />,
      danger: true,
      onClick: ({ domEvent }) => {
        domEvent.stopPropagation();
        modal.confirm({
          title: `删除「${project.title}」？`,
          content: '删除后无法恢复该本地项目的场景快照。',
          okText: '确认删除',
          okButtonProps: { danger: true },
          cancelText: '取消',
          onOk: () => handleDelete(project),
        });
      },
    },
  ];

  const navItems: { key: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'projects', label: '项目工作区', icon: <FolderOutlined />, badge: projects.length },
    { key: 'templates', label: '案例与社区', icon: <AppstoreOutlined />, badge: STUDIO_TEMPLATES.length },
    { key: 'assets', label: '预设资产库', icon: <BlockOutlined /> },
    { key: 'settings', label: '偏好与快捷键', icon: <SettingOutlined /> },
  ];

  return (
    <div className="studio-home">
      {/* 左侧导航栏 */}
      <aside className="studio-home__sidebar">
        <div className="studio-home__brand">
          <div className="studio-home__logo-mark">
            <BrandLogo size={26} title="" />
          </div>
          <div className="studio-home__brand-text">
            <span className="brand-name">
              Cerebro<span className="brand-name__accent">3D</span>
            </span>
            <span className="brand-tag">STUDIO</span>
          </div>
        </div>

        <div className="studio-home__cta-wrap">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            block
            size="middle"
            onClick={() => setCreateModalOpen(true)}
          >
            新建 3D 项目
          </Button>
        </div>

        <nav className="studio-home__nav" aria-label="主导航">
          {navItems.map((item) => (
            <button
              key={item.key}
              className={`studio-home__nav-item ${activeNav === item.key ? 'is-active' : ''}`}
              onClick={() => setActiveNav(item.key)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
              {item.badge !== undefined && <span className="nav-badge tabular-nums">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="studio-home__sidebar-footer">
          <div className="footer-meta">
            <span>本地工作区</span>
            <span className="tabular-nums">v2.0</span>
          </div>
          <div className="footer-sub">Three.js · React Three Fiber · PBR</div>
        </div>
      </aside>

      {/* 主工作区 */}
      <main className="studio-home__main">
        {/* 顶栏 */}
        <header className="studio-home__topbar">
          <div className="topbar-left">
            <h1 className="topbar-title">
              {activeNav === 'projects' && '项目工作区'}
              {activeNav === 'templates' && '官方案例与社区精选'}
              {activeNav === 'assets' && '预设资产与材质库'}
              {activeNav === 'settings' && '编辑器偏好与快捷键'}
            </h1>
          </div>

          <div className="topbar-right">
            {(activeNav === 'projects' || activeNav === 'templates') && (
              <>
                <Input
                  className="topbar-search"
                  prefix={<SearchOutlined />}
                  placeholder={
                    activeNav === 'templates'
                      ? '搜索案例名称、作者、标签（如 赛博 / 折射 / 关键帧）...'
                      : '搜索项目名称、分类...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  allowClear
                />
                {activeNav === 'projects' && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json"
                      style={{ display: 'none' }}
                      onChange={handleImportJSONFile}
                    />
                    <Tooltip title="导入 .cerebro.json 项目快照">
                      <Button
                        icon={<UploadOutlined />}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        导入快照
                      </Button>
                    </Tooltip>
                  </>
                )}
              </>
            )}
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateModalOpen(true)}
            >
              新建项目
            </Button>
          </div>
        </header>

        {/* 内容滚动区 */}
        <div className="studio-home__content">
          {activeNav === 'projects' && (
            <>
              {/* 官方与社区精选案例快速启动条 */}
              <section className="workspace-section">
                <div className="section-header">
                  <div>
                    <h2 className="section-title">官方与社区精选案例</h2>
                    <p className="section-desc">
                      完整预置 3D 模型、布光、镜面展台、后期辉光、关键帧与交互态，点击一键复刻进编辑器
                    </p>
                  </div>
                  <button
                    className="section-link"
                    onClick={() => setActiveNav('templates')}
                  >
                    探索全部 {STUDIO_TEMPLATES.length} 个案例与模板 <RightOutlined />
                  </button>
                </div>

                <div className="quick-template-row">
                  {quickShowcaseTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      className="quick-template-card"
                      onClick={() => handleQuickCreateFromTemplate(tpl.id)}
                    >
                      <div className="quick-template-card__thumb">
                        <TemplatePreviewArt
                          templateId={tpl.id}
                          imageUrl={templateThumbs[tpl.id]}
                        />
                        <span
                          className={`showcase-source-pill ${
                            tpl.source === 'community' ? 'is-community' : 'is-official'
                          }`}
                        >
                          {tpl.source === 'community' ? '社区热门' : '官方精选'}
                        </span>
                      </div>
                      <div className="quick-template-card__body">
                        <div className="quick-template-card__title">{tpl.name}</div>
                        <div className="quick-template-card__sub">
                          <span>{tpl.author}</span>
                          <span className="dot">·</span>
                          <span>{tpl.tags.slice(0, 2).join(' / ')}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* 我的项目列表 */}
              <section className="workspace-section">
                <div className="section-header">
                  <div className="filter-bar">
                    {CATEGORY_FILTERS.map((cat) => (
                      <button
                        key={cat}
                        className={`filter-pill ${categoryFilter === cat ? 'is-active' : ''}`}
                        onClick={() => setCategoryFilter(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="view-controls">
                    <span className="project-total tabular-nums">{filteredProjects.length} 个项目</span>
                    <div className="view-toggle">
                      <Tooltip title="网格视图">
                        <button
                          className={`view-toggle-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
                          onClick={() => setViewMode('grid')}
                        >
                          <AppstoreAddOutlined />
                        </button>
                      </Tooltip>
                      <Tooltip title="列表视图">
                        <button
                          className={`view-toggle-btn ${viewMode === 'list' ? 'is-active' : ''}`}
                          onClick={() => setViewMode('list')}
                        >
                          <UnorderedListOutlined />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                </div>

                {filteredProjects.length === 0 ? (
                  <div className="workspace-empty">
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description="未找到匹配的项目"
                    >
                      <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalOpen(true)}>
                        创建第一个项目
                      </Button>
                    </Empty>
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className="projects-grid">
                    {filteredProjects.map((project) => (
                      <article
                        key={project.id}
                        className="project-card"
                        onClick={() => openProject(project)}
                      >
                        <div className="project-card__preview">
                          {project.thumbnail ? (
                            <img src={project.thumbnail} alt={project.title} />
                          ) : (
                            <TemplatePreviewArt
                              templateId={project.templateId}
                              imageUrl={templateThumbs[project.templateId]}
                            />
                          )}
                          <span className="project-card__category">{project.category}</span>
                        </div>

                        <div className="project-card__body">
                          <div className="project-card__head">
                            <h3 className="project-card__title" title={project.title}>
                              {project.title}
                            </h3>
                            <Dropdown
                              menu={{ items: buildCardMenu(project) }}
                              trigger={['click']}
                              placement="bottomRight"
                            >
                              <button
                                className="project-card__more"
                                onClick={(e) => e.stopPropagation()}
                                aria-label="更多操作"
                              >
                                <MoreOutlined />
                              </button>
                            </Dropdown>
                          </div>

                          <div className="project-card__meta">
                            <span className="meta-item">
                              <ClockCircleOutlined />
                              {formatRelativeTime(project.updatedAt)}
                            </span>
                            <span className="meta-dot" />
                            <span className="meta-item tabular-nums">
                              {project.objectCount} 个对象
                            </span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="projects-list">
                    <div className="projects-list__head">
                      <span>项目名称</span>
                      <span>分类</span>
                      <span>对象数</span>
                      <span>更新时间</span>
                      <span>操作</span>
                    </div>
                    {filteredProjects.map((project) => (
                      <div
                        key={project.id}
                        className="projects-list__row"
                        onClick={() => openProject(project)}
                      >
                        <div className="list-title-cell">
                          <div className="list-thumb">
                            {project.thumbnail ? (
                              <img src={project.thumbnail} alt={project.title} />
                            ) : (
                              <TemplatePreviewArt templateId={project.templateId} />
                            )}
                          </div>
                          <div>
                            <div className="list-title">{project.title}</div>
                            {project.description && (
                              <div className="list-desc">{project.description}</div>
                            )}
                          </div>
                        </div>
                        <span className="list-tag">{project.category}</span>
                        <span className="tabular-nums">{project.objectCount}</span>
                        <span className="list-time">{formatRelativeTime(project.updatedAt)}</span>
                        <div className="list-actions" onClick={(e) => e.stopPropagation()}>
                          <Tooltip title="重命名">
                            <button
                              onClick={() => {
                                setRenamingProject(project);
                                setRenameValue(project.title);
                              }}
                            >
                              <EditOutlined />
                            </button>
                          </Tooltip>
                          <Tooltip title="创建副本">
                            <button onClick={() => handleDuplicate(project)}>
                              <CopyOutlined />
                            </button>
                          </Tooltip>
                          <Popconfirm
                            title={`确认删除「${project.title}」？`}
                            onConfirm={() => handleDelete(project)}
                            okText="删除"
                            cancelText="取消"
                          >
                            <button className="danger">
                              <DeleteOutlined />
                            </button>
                          </Popconfirm>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {activeNav === 'templates' && (
            <section className="workspace-section">
              <div className="section-header">
                <div className="filter-bar">
                  {TEMPLATE_FILTERS.map((flt) => (
                    <button
                      key={flt}
                      className={`filter-pill ${templateFilter === flt ? 'is-active' : ''}`}
                      onClick={() => setTemplateFilter(flt)}
                    >
                      {flt}
                    </button>
                  ))}
                </div>
                <span className="project-total tabular-nums">
                  {filteredTemplates.length} 个精选场景
                </span>
              </div>

              {filteredTemplates.length === 0 ? (
                <div className="workspace-empty">
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="未找到匹配的官方案例或社区项目"
                  />
                </div>
              ) : (
                <div className="templates-gallery">
                  {filteredTemplates.map((tpl) => (
                    <div key={tpl.id} className="template-detail-card">
                      <div
                        className="template-detail-card__preview"
                        onClick={() => handleQuickCreateFromTemplate(tpl.id)}
                      >
                        <TemplatePreviewArt
                          templateId={tpl.id}
                          imageUrl={templateThumbs[tpl.id]}
                        />
                        <span
                          className={`showcase-source-pill ${
                            tpl.source === 'community' ? 'is-community' : 'is-official'
                          }`}
                        >
                          {tpl.source === 'community' ? '社区热门' : '官方精选'}
                        </span>
                        <div className="showcase-feature-pills">
                          {tpl.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="feature-pill">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="template-detail-card__body">
                        <div className="template-detail-card__top">
                          <span className="showcase-author">
                            <span
                              className="author-dot"
                              style={{ background: tpl.authorAvatarColor }}
                            />
                            {tpl.author}
                          </span>
                          <span className="template-objects tabular-nums">
                            {tpl.externalModels && tpl.externalModels.length > 0
                              ? `GLB 大模型 · ${tpl.remixes.toLocaleString()} 次复刻`
                              : `${tpl.objects.length} 对象 · ${tpl.remixes.toLocaleString()} 次复刻`}
                          </span>
                        </div>
                        <h3>{tpl.name}</h3>
                        <p>{tpl.description}</p>
                        <Button
                          type="primary"
                          block
                          onClick={() => handleQuickCreateFromTemplate(tpl.id)}
                        >
                          {tpl.source === 'community' ? '复刻此社区项目到编辑器' : '使用此官方模板创建'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeNav === 'assets' && (
            <>
              <section className="workspace-section">
                <div className="section-header">
                  <div>
                    <h2 className="section-title">内置基础几何体与组合道具</h2>
                    <p className="section-desc">
                      实时 3D 棚拍预览，点击任意资产可直接以该物体启动新场景，或在编辑器底部资产库随时插入
                    </p>
                  </div>
                </div>
                <div className="asset-library-grid">
                  {[...PRIMITIVE_ASSETS, ...ASSEMBLY_ASSETS].map((asset) => {
                    const thumbKey =
                      asset.category === 'assembly'
                        ? `assembly:${asset.kind}`
                        : `primitive:${asset.kind}`;
                    const thumbUrl = assetThumbs[thumbKey];
                    return (
                      <div key={asset.kind} className="asset-showcase-card">
                        <div className="asset-showcase-card__thumb">
                          {thumbUrl ? (
                            <img src={thumbUrl} alt={asset.name} draggable={false} />
                          ) : (
                            <span
                              className="asset-color-dot"
                              style={{ background: asset.defaultColor }}
                            />
                          )}
                          <span className="asset-kind-tag">
                            {asset.category === 'assembly' ? '多部件组合' : '基础几何'}
                          </span>
                        </div>
                        <div className="asset-showcase-card__name">{asset.name}</div>
                        <div className="asset-showcase-card__desc">{asset.description}</div>
                        <Button
                          size="small"
                          onClick={() => handleQuickCreateFromTemplate('blank', asset.kind)}
                        >
                          在编辑器中打开
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="workspace-section">
                <div className="section-header">
                  <div>
                    <h2 className="section-title">PBR 物理材质预设</h2>
                    <p className="section-desc">
                      编辑器选中任意模型后，可在材质面板或资产库中一键应用以下物理材质
                    </p>
                  </div>
                </div>
                <div className="material-preset-grid">
                  {MATERIAL_PRESETS.map((preset) => {
                    const thumbUrl = assetThumbs[`material:${preset.id}`];
                    return (
                      <div key={preset.id} className="material-swatch-card">
                        {thumbUrl ? (
                          <div className="material-swatch-thumb">
                            <img src={thumbUrl} alt={preset.name} draggable={false} />
                          </div>
                        ) : (
                          <div
                            className="material-swatch-sphere"
                            style={{ background: preset.previewGradient }}
                          />
                        )}
                        <div className="material-swatch-info">
                          <div className="swatch-name">{preset.name}</div>
                          <div className="swatch-params tabular-nums">
                            M {preset.metalness.toFixed(2)} · R {preset.roughness.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {activeNav === 'settings' && (
            <div className="settings-layout">
              <section className="settings-card">
                <h2 className="section-title">默认编辑器行为</h2>
                <div className="settings-rows">
                  <div className="settings-row">
                    <div>
                      <div className="settings-label">新建场景默认显示网格</div>
                      <div className="settings-hint">进入 3D 视口时默认开启地面基准参考网格</div>
                    </div>
                    <Switch
                      checked={preferences.defaultGridVisible}
                      onChange={(v) => handlePreferenceChange('defaultGridVisible', v)}
                    />
                  </div>

                  <div className="settings-row">
                    <div>
                      <div className="settings-label">默认变换工具</div>
                      <div className="settings-hint">选中对象后默认激活的 Gizmo 操作模式</div>
                    </div>
                    <Select
                      style={{ width: 140 }}
                      value={preferences.defaultTransformMode}
                      onChange={(v) => handlePreferenceChange('defaultTransformMode', v)}
                      options={[
                        { value: 'translate', label: '移动 (W)' },
                        { value: 'rotate', label: '旋转 (E)' },
                        { value: 'scale', label: '缩放 (R)' },
                      ]}
                    />
                  </div>

                  <div className="settings-row">
                    <div>
                      <div className="settings-label">默认坐标空间</div>
                      <div className="settings-hint">变换轴对齐到世界坐标系还是物体自身坐标系</div>
                    </div>
                    <Select
                      style={{ width: 140 }}
                      value={preferences.defaultTransformSpace}
                      onChange={(v) => handlePreferenceChange('defaultTransformSpace', v)}
                      options={[
                        { value: 'world', label: '世界坐标 (World)' },
                        { value: 'local', label: '本地坐标 (Local)' },
                      ]}
                    />
                  </div>

                  <div className="settings-row">
                    <div>
                      <div className="settings-label">默认启用网格吸附（Snap）</div>
                      <div className="settings-hint">拖拽对象时按固定步长吸附移动与旋转角度</div>
                    </div>
                    <Switch
                      checked={preferences.snapEnabled}
                      onChange={(v) => handlePreferenceChange('snapEnabled', v)}
                    />
                  </div>

                  <div className="settings-row">
                    <div>
                      <div className="settings-label">移动吸附步长（米）</div>
                      <div className="settings-hint">开启吸附后平移的最小网格间隔</div>
                    </div>
                    <InputNumber
                      min={0.1}
                      max={10}
                      step={0.1}
                      value={preferences.snapTranslateStep}
                      onChange={(v) => handlePreferenceChange('snapTranslateStep', Number(v ?? 0.5))}
                    />
                  </div>
                </div>
              </section>

              <section className="settings-card">
                <h2 className="section-title">快捷键一览</h2>
                <div className="shortcuts-grid">
                  {SHORTCUT_GROUPS.map((group) => (
                    <div key={group.title} className="shortcut-group">
                      <h3>{group.title}</h3>
                      <ul>
                        {group.items.map((item) => (
                          <li key={item.desc}>
                            <span className="shortcut-desc">{item.desc}</span>
                            <span className="shortcut-keys">
                              {item.keys.map((k) => (
                                <kbd key={k} className="studio-kbd">
                                  {k}
                                </kbd>
                              ))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>

      {/* 新建项目弹窗 */}
      <Modal
        title="新建 3D 项目"
        open={createModalOpen}
        onCancel={() => setCreateModalOpen(false)}
        onOk={handleCreateSubmit}
        okText="创建并进入编辑器"
        cancelText="取消"
        width={600}
      >
        <div className="create-project-form">
          <div className="form-field">
            <label>项目名称</label>
            <Input
              placeholder="例如：新品渲染展台"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onPressEnter={handleCreateSubmit}
              autoFocus
            />
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label>项目分类</label>
              <Select
                value={newCategory}
                onChange={setNewCategory}
                options={[
                  { value: '产品展示', label: '产品展示' },
                  { value: '材质实验', label: '材质实验' },
                  { value: '空间构筑', label: '空间构筑' },
                  { value: '模型审阅', label: '模型审阅' },
                  { value: '自定义', label: '自定义' },
                ]}
              />
            </div>
            <div className="form-field">
              <label>备注描述（可选）</label>
              <Input
                placeholder="简短记录场景用途"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label>选择启动模板</label>
            <div className="modal-template-grid">
              {STUDIO_TEMPLATES.map((tpl) => (
                <button
                  type="button"
                  key={tpl.id}
                  className={`modal-template-option ${newTemplateId === tpl.id ? 'is-selected' : ''}`}
                  onClick={() => setNewTemplateId(tpl.id)}
                >
                  <div className="option-thumb">
                    <TemplatePreviewArt
                      templateId={tpl.id}
                      imageUrl={templateThumbs[tpl.id]}
                    />
                  </div>
                  <div className="option-name">{tpl.name}</div>
                  <div className="option-sub">{tpl.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* 重命名弹窗 */}
      <Modal
        title="重命名项目"
        open={Boolean(renamingProject)}
        onCancel={() => setRenamingProject(null)}
        onOk={handleRenameConfirm}
        okText="确认"
        cancelText="取消"
        width={400}
      >
        <Input
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          onPressEnter={handleRenameConfirm}
          placeholder="输入新项目名称"
          autoFocus
        />
      </Modal>
    </div>
  );
};

export default HomePage;
