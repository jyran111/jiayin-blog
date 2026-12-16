import { z } from 'zod';

const promptSchema = z.object({
  topic: z.enum(['performance', 'architecture', 'webgl']).default('performance'),
});

const SCRIPTS: Record<'performance' | 'architecture' | 'webgl', string[]> = {
  performance: [
    '【首屏与渲染性能优化检查清单】\n',
    '1. 路由级与组件级代码分割：Three.js 等重型图形库通过动态导入延迟加载，不阻塞首屏 LCP。\n',
    '2. 长列表虚拟化：面对万级数据，仅挂载可视区加缓冲区的约 18~24 个 DOM 节点，滚动偏移使用 transform 避免重排。\n',
    '3. 状态订阅粒度控制：全局状态采用细粒度 Selector 订阅，避免局部输入或高频动画触发整棵组件树重渲染。\n',
    '4. 资源与缓存：图片按设备像素比和格式分级压缩，静态产物配合强缓存与指纹哈希实现零闪烁更新。\n',
  ],
  architecture: [
    '【现代前端全栈分层架构要点】\n',
    '1. 服务端组件（RSC）与客户端岛屿解耦：文章正文、SEO 元数据与站点地图在服务端直出，交互面板按需水合。\n',
    '2. BFF 路由层校验：Next.js Route Handlers 结合 Zod 做入参 Schema 校验，隔离底层存储与前端视图。\n',
    '3. 请求容错与并发控制：401 无感刷新使用刷新锁与等待队列避免并发重登；大文件上传通过并发池与断点续传保证弱网稳定。\n',
    '4. 可持续交付：独立 Docker 多阶段镜像搭配静态类型检查与单元测试门禁，降低发布风险。\n',
  ],
  webgl: [
    '【WebGL / Three.js 工程落地关键点】\n',
    '1. 零重型资产启动：采用参数化几何与法线雕塑构建交互式 3D 人脸，首屏加载不受大体积模型文件拖累。\n',
    '2. 物理手感插值：指针追踪和预设视角切换均采用指数弹簧阻尼，兼顾 60Hz 与 120Hz 高刷屏的帧率一致性。\n',
    '3. 显存与上下文释放：组件卸载时完整遍历清理 Geometry、Material 与 WebGLRenderer，避免多页面切换后上下文耗尽。\n',
    '4. 跨端降级体验：限制设备像素比上限控制功耗，在不支持 WebGL 的环境下平滑降级展示信息卡片。\n',
  ],
};

export async function POST(request: Request) {
  let raw: unknown = {};
  try {
    raw = await request.json();
  } catch {
    raw = {};
  }
  const parsed = promptSchema.safeParse(raw);
  const topic = parsed.success ? parsed.data.topic : 'performance';
  const chunks = SCRIPTS[topic];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      for (const sentence of chunks) {
        for (const char of sentence) {
          if (request.signal.aborted) {
            controller.close();
            return;
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: char })}\n\n`));
          await new Promise((resolve) => setTimeout(resolve, 18));
        }
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
