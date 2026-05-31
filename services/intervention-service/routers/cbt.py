"""
心晴 MindEase - CBT课程API路由
"""
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, and_
from loguru import logger

from database import get_db
from models.intervention import (
    CBTCourse,
    CBTModule,
    CBTProgress,
    CourseDifficulty
)
from schemas.intervention import (
    CBTCourseResponse,
    CBTCourseList,
    CBTModuleResponse,
    CBTProgressCreate,
    CBTProgressResponse
)
from config import settings


router = APIRouter(prefix="/api/v1/cbt", tags=["CBT课程"])


def generate_progress_id() -> str:
    """生成进度ID"""
    return f"progress_{uuid.uuid4().hex[:16]}"


# 预定义的CBT课程数据（模拟）
MOCK_CBT_COURSES = [
    {
        "course_id": "cbt_anxiety_001",
        "title": "焦虑管理CBT课程",
        "description": "通过认知行为疗法帮助你理解和管理焦虑情绪，学习实用的应对技巧。",
        "difficulty": "beginner",
        "category": "焦虑管理",
        "tags": ["焦虑", "CBT", "情绪管理"],
        "total_modules": 6,
        "total_duration_minutes": 180,
        "target_issues": ["焦虑症", "广泛性焦虑", "社交焦虑"],
        "target_symptoms": ["紧张", "担忧", "失眠", "心悸"],
        "modules": [
            {
                "module_id": "module_001",
                "title": "认识焦虑",
                "description": "了解焦虑的本质和常见表现",
                "order_index": 1,
                "duration_minutes": 30,
                "content": "## 什么是焦虑？\n\n焦虑是一种正常的情绪反应...",
                "exercises": [{"type": "reflection", "title": "记录你的焦虑表现"}]
            },
            {
                "module_id": "module_002",
                "title": "识别焦虑触发因素",
                "description": "学会识别引发焦虑的具体因素",
                "order_index": 2,
                "duration_minutes": 30,
                "content": "## 焦虑触发因素\n\n焦虑往往由特定的情境或想法触发...",
                "exercises": [{"type": "journal", "title": "焦虑触发日记"}]
            },
            {
                "module_id": "module_003",
                "title": "认知重构技术",
                "description": "学习识别和改变负面思维模式",
                "order_index": 3,
                "duration_minutes": 45,
                "content": "## 认知重构\n\n我们的想法会影响情绪...",
                "exercises": [{"type": "cbt_exercise", "title": "思维记录表"}]
            },
            {
                "module_id": "module_004",
                "title": "放松训练",
                "description": "掌握深呼吸和渐进性肌肉放松技巧",
                "order_index": 4,
                "duration_minutes": 30,
                "content": "## 放松技巧\n\n身体放松有助于缓解焦虑...",
                "exercises": [{"type": "practice", "title": "深呼吸练习"}]
            },
            {
                "module_id": "module_005",
                "title": "行为实验",
                "description": "通过实际行动验证和改变焦虑想法",
                "order_index": 5,
                "duration_minutes": 30,
                "content": "## 行为实验\n\n行为实验是CBT的核心技术...",
                "exercises": [{"type": "behavioral", "title": "设计你的行为实验"}]
            },
            {
                "module_id": "module_006",
                "title": "预防复发",
                "description": "建立长期管理焦虑的策略",
                "order_index": 6,
                "duration_minutes": 15,
                "content": "## 维持进步\n\n学习如何在未来保持心理健康...",
                "exercises": [{"type": "plan", "title": "制定个人维护计划"}]
            }
        ]
    },
    {
        "course_id": "cbt_depression_001",
        "title": "抑郁情绪管理课程",
        "description": "帮助你理解抑郁情绪，学习通过行为激活和认知重构来改善心情。",
        "difficulty": "intermediate",
        "category": "抑郁管理",
        "tags": ["抑郁", "情绪低落", "行为激活"],
        "total_modules": 8,
        "total_duration_minutes": 240,
        "target_issues": ["抑郁症", "情绪低落", "兴趣丧失"],
        "target_symptoms": ["悲伤", "疲劳", "注意力下降", "睡眠问题"],
        "modules": []
    },
    {
        "course_id": "cbt_stress_001",
        "title": "压力管理基础课程",
        "description": "学习识别压力源，建立健康的压力应对机制。",
        "difficulty": "beginner",
        "category": "压力管理",
        "tags": ["压力", "工作压力", "生活平衡"],
        "total_modules": 5,
        "total_duration_minutes": 150,
        "target_issues": ["工作压力", "生活压力", "时间管理"],
        "target_symptoms": ["疲劳", "紧张", "失眠", "注意力不集中"],
        "modules": []
    },
    {
        "course_id": "mindfulness_001",
        "title": "正念冥想入门",
        "description": "通过正念练习培养对当下的觉察，减少焦虑和压力。",
        "difficulty": "beginner",
        "category": "正念冥想",
        "tags": ["正念", "冥想", "放松"],
        "total_modules": 4,
        "total_duration_minutes": 120,
        "target_issues": ["焦虑", "压力", "注意力问题"],
        "target_symptoms": ["紧张", "失眠", "注意力分散"],
        "modules": []
    },
    {
        "course_id": "relaxation_001",
        "title": "放松训练课程",
        "description": "系统学习多种放松技巧，包括深呼吸、渐进性肌肉放松等。",
        "difficulty": "beginner",
        "category": "放松训练",
        "tags": ["放松", "呼吸", "肌肉放松"],
        "total_modules": 3,
        "total_duration_minutes": 90,
        "target_issues": ["焦虑", "紧张", "失眠"],
        "target_symptoms": ["肌肉紧张", "心悸", "呼吸急促"],
        "modules": []
    }
]


@router.get("/courses", response_model=CBTCourseList)
async def get_cbt_courses(
    category: Optional[str] = None,
    difficulty: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db)
):
    """
    获取CBT课程列表
    
    - **category**: 课程分类筛选
    - **difficulty**: 难度筛选
    - **search**: 搜索关键词
    """
    try:
        # 查询数据库
        query = select(CBTCourse).where(CBTCourse.is_published == True)
        
        if category:
            query = query.where(CBTCourse.category == category)
        if difficulty:
            query = query.where(CBTCourse.difficulty == CourseDifficulty(difficulty))
        
        # 计算总数
        count_query = select(func.count()).select_from(query.subquery())
        total_result = await db.execute(count_query)
        db_total = total_result.scalar()
        
        # 分页查询
        query = query.order_by(desc(CBTCourse.average_rating))
        query = query.offset((page - 1) * page_size).limit(page_size)
        
        result = await db.execute(query)
        db_courses = result.scalars().all()
        
        # 如果数据库没有课程，返回模拟数据
        courses = []
        if db_courses:
            for course in db_courses:
                # 获取模块
                modules_result = await db.execute(
                    select(CBTModule)
                    .where(CBTModule.course_id == course.course_id)
                    .order_by(CBTModule.order_index)
                )
                modules = modules_result.scalars().all()
                
                course_response = CBTCourseResponse(
                    course_id=course.course_id,
                    title=course.title,
                    description=course.description,
                    cover_image=course.cover_image,
                    difficulty=course.difficulty,
                    category=course.category,
                    tags=course.tags or [],
                    total_modules=course.total_modules,
                    total_duration_minutes=course.total_duration_minutes,
                    target_issues=course.target_issues or [],
                    target_symptoms=course.target_symptoms or [],
                    enrollment_count=course.enrollment_count,
                    completion_rate=course.completion_rate,
                    average_rating=course.average_rating,
                    is_published=course.is_published,
                    modules=[CBTModuleResponse.model_validate(m) for m in modules],
                    created_at=course.created_at
                )
                courses.append(course_response)
        else:
            # 使用模拟数据
            filtered_courses = MOCK_CBT_COURSES
            
            if category:
                filtered_courses = [c for c in filtered_courses if c["category"] == category]
            if difficulty:
                filtered_courses = [c for c in filtered_courses if c["difficulty"] == difficulty]
            if search:
                filtered_courses = [
                    c for c in filtered_courses 
                    if search.lower() in c["title"].lower() or search.lower() in c["description"].lower()
                ]
            
            for course_data in filtered_courses:
                modules = [
                    CBTModuleResponse(
                        module_id=m["module_id"],
                        course_id=course_data["course_id"],
                        title=m["title"],
                        description=m["description"],
                        order_index=m["order_index"],
                        content=m.get("content"),
                        duration_minutes=m["duration_minutes"],
                        exercises=m.get("exercises", []),
                        quiz=m.get("quiz", {})
                    )
                    for m in course_data.get("modules", [])
                ]
                
                course_response = CBTCourseResponse(
                    course_id=course_data["course_id"],
                    title=course_data["title"],
                    description=course_data["description"],
                    cover_image=course_data.get("cover_image"),
                    difficulty=CourseDifficulty(course_data["difficulty"]),
                    category=course_data["category"],
                    tags=course_data.get("tags", []),
                    total_modules=course_data["total_modules"],
                    total_duration_minutes=course_data["total_duration_minutes"],
                    target_issues=course_data.get("target_issues", []),
                    target_symptoms=course_data.get("target_symptoms", []),
                    enrollment_count=course_data.get("enrollment_count", 100),
                    completion_rate=course_data.get("completion_rate", 0.75),
                    average_rating=course_data.get("average_rating", 4.5),
                    is_published=True,
                    modules=modules,
                    created_at=datetime.utcnow()
                )
                courses.append(course_response)
        
        total = len(courses) if not db_courses else db_total
        
        return CBTCourseList(
            courses=courses,
            total=total,
            page=page,
            page_size=page_size
        )
        
    except Exception as e:
        logger.error(f"Error getting CBT courses: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取课程列表失败"
        )


@router.get("/course/{course_id}", response_model=CBTCourseResponse)
async def get_cbt_course(
    course_id: str,
    db: AsyncSession = Depends(get_db)
):
    """获取CBT课程详情"""
    # 先查询数据库
    result = await db.execute(
        select(CBTCourse).where(CBTCourse.course_id == course_id)
    )
    course = result.scalar_one_or_none()
    
    if course:
        # 获取模块
        modules_result = await db.execute(
            select(CBTModule)
            .where(CBTModule.course_id == course_id)
            .order_by(CBTModule.order_index)
        )
        modules = modules_result.scalars().all()
        
        return CBTCourseResponse(
            course_id=course.course_id,
            title=course.title,
            description=course.description,
            cover_image=course.cover_image,
            difficulty=course.difficulty,
            category=course.category,
            tags=course.tags or [],
            total_modules=course.total_modules,
            total_duration_minutes=course.total_duration_minutes,
            target_issues=course.target_issues or [],
            target_symptoms=course.target_symptoms or [],
            enrollment_count=course.enrollment_count,
            completion_rate=course.completion_rate,
            average_rating=course.average_rating,
            is_published=course.is_published,
            modules=[CBTModuleResponse.model_validate(m) for m in modules],
            created_at=course.created_at
        )
    
    # 查找模拟数据
    for course_data in MOCK_CBT_COURSES:
        if course_data["course_id"] == course_id:
            modules = [
                CBTModuleResponse(
                    module_id=m["module_id"],
                    course_id=course_id,
                    title=m["title"],
                    description=m["description"],
                    order_index=m["order_index"],
                    content=m.get("content"),
                    duration_minutes=m["duration_minutes"],
                    exercises=m.get("exercises", []),
                    quiz=m.get("quiz", {})
                )
                for m in course_data.get("modules", [])
            ]
            
            return CBTCourseResponse(
                course_id=course_data["course_id"],
                title=course_data["title"],
                description=course_data["description"],
                cover_image=course_data.get("cover_image"),
                difficulty=CourseDifficulty(course_data["difficulty"]),
                category=course_data["category"],
                tags=course_data.get("tags", []),
                total_modules=course_data["total_modules"],
                total_duration_minutes=course_data["total_duration_minutes"],
                target_issues=course_data.get("target_issues", []),
                target_symptoms=course_data.get("target_symptoms", []),
                enrollment_count=course_data.get("enrollment_count", 100),
                completion_rate=course_data.get("completion_rate", 0.75),
                average_rating=course_data.get("average_rating", 4.5),
                is_published=True,
                modules=modules,
                created_at=datetime.utcnow()
            )
    
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="课程不存在"
    )


@router.get("/module/{module_id}", response_model=CBTModuleResponse)
async def get_cbt_module(
    module_id: str,
    db: AsyncSession = Depends(get_db)
):
    """获取CBT模块详情"""
    # 查询数据库
    result = await db.execute(
        select(CBTModule).where(CBTModule.module_id == module_id)
    )
    module = result.scalar_one_or_none()
    
    if module:
        return CBTModuleResponse.model_validate(module)
    
    # 查找模拟数据
    for course_data in MOCK_CBT_COURSES:
        for module_data in course_data.get("modules", []):
            if module_data["module_id"] == module_id:
                return CBTModuleResponse(
                    module_id=module_data["module_id"],
                    course_id=course_data["course_id"],
                    title=module_data["title"],
                    description=module_data["description"],
                    order_index=module_data["order_index"],
                    content=module_data.get("content"),
                    duration_minutes=module_data["duration_minutes"],
                    exercises=module_data.get("exercises", []),
                    quiz=module_data.get("quiz", {})
                )
    
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="模块不存在"
    )


@router.post("/enroll", response_model=CBTProgressResponse, status_code=status.HTTP_201_CREATED)
async def enroll_cbt_course(
    request: CBTProgressCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    报名CBT课程
    
    - **user_id**: 用户ID
    - **course_id**: 课程ID
    """
    try:
        # 检查是否已报名
        existing_result = await db.execute(
            select(CBTProgress).where(and_(
                CBTProgress.user_id == request.user_id,
                CBTProgress.course_id == request.course_id
            ))
        )
        existing = existing_result.scalar_one_or_none()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="已经报名过该课程"
            )
        
        progress_id = generate_progress_id()
        
        # 获取课程的第一个模块
        first_module_id = None
        for course_data in MOCK_CBT_COURSES:
            if course_data["course_id"] == request.course_id:
                modules = course_data.get("modules", [])
                if modules:
                    first_module_id = modules[0]["module_id"]
                break
        
        progress = CBTProgress(
            progress_id=progress_id,
            user_id=request.user_id,
            course_id=request.course_id,
            plan_id=request.plan_id,
            current_module_id=first_module_id,
            completed_modules=[]
        )
        
        db.add(progress)
        
        # 更新课程报名人数
        course_result = await db.execute(
            select(CBTCourse).where(CBTCourse.course_id == request.course_id)
        )
        course = course_result.scalar_one_or_none()
        if course:
            course.enrollment_count += 1
        
        await db.commit()
        await db.refresh(progress)
        
        logger.info(f"User {request.user_id} enrolled in course {request.course_id}")
        
        return CBTProgressResponse.model_validate(progress)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error enrolling in course: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="报名课程失败"
        )


@router.get("/progress/{user_id}/{course_id}", response_model=CBTProgressResponse)
async def get_cbt_progress(
    user_id: int,
    course_id: str,
    db: AsyncSession = Depends(get_db)
):
    """获取用户课程学习进度"""
    result = await db.execute(
        select(CBTProgress).where(and_(
            CBTProgress.user_id == user_id,
            CBTProgress.course_id == course_id
        ))
    )
    progress = result.scalar_one_or_none()
    
    if not progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="未找到学习进度"
        )
    
    return CBTProgressResponse.model_validate(progress)


@router.put("/progress/{progress_id}/complete-module", response_model=CBTProgressResponse)
async def complete_module(
    progress_id: str,
    module_id: str,
    time_spent: int = 0,
    note: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """完成模块学习"""
    result = await db.execute(
        select(CBTProgress).where(CBTProgress.progress_id == progress_id)
    )
    progress = result.scalar_one_or_none()
    
    if not progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="学习进度不存在"
        )
    
    # 添加到已完成模块
    if module_id not in progress.completed_modules:
        completed = progress.completed_modules or []
        completed.append(module_id)
        progress.completed_modules = completed
    
    # 更新学习时长
    progress.time_spent_minutes += time_spent
    
    # 更新最后访问时间
    progress.last_accessed_at = datetime.utcnow()
    
    # 添加笔记
    if note:
        notes = progress.notes or []
        notes.append({
            "module_id": module_id,
            "note": note,
            "timestamp": datetime.utcnow().isoformat()
        })
        progress.notes = notes
    
    # 计算进度百分比
    course_data = None
    for c in MOCK_CBT_COURSES:
        if c["course_id"] == progress.course_id:
            course_data = c
            break
    
    if course_data:
        total_modules = course_data["total_modules"]
        progress.progress_percentage = int(len(progress.completed_modules) / total_modules * 100)
        
        # 更新当前模块
        modules = course_data.get("modules", [])
        for i, m in enumerate(modules):
            if m["module_id"] == module_id and i + 1 < len(modules):
                progress.current_module_id = modules[i + 1]["module_id"]
                break
        
        # 检查是否完成
        if len(progress.completed_modules) >= total_modules:
            progress.is_completed = True
            progress.completed_at = datetime.utcnow()
    
    await db.commit()
    await db.refresh(progress)
    
    return CBTProgressResponse.model_validate(progress)


@router.get("/progress/{user_id}", response_model=List[CBTProgressResponse])
async def get_user_all_progress(
    user_id: int,
    db: AsyncSession = Depends(get_db)
):
    """获取用户所有课程进度"""
    result = await db.execute(
        select(CBTProgress).where(CBTProgress.user_id == user_id)
    )
    progresses = result.scalars().all()
    
    return [CBTProgressResponse.model_validate(p) for p in progresses]


@router.get("/categories")
async def get_course_categories():
    """获取课程分类列表"""
    categories = [
        {"id": "anxiety", "name": "焦虑管理", "description": "帮助管理焦虑情绪"},
        {"id": "depression", "name": "抑郁管理", "description": "改善抑郁情绪"},
        {"id": "stress", "name": "压力管理", "description": "应对生活和工作压力"},
        {"id": "mindfulness", "name": "正念冥想", "description": "培养正念觉察"},
        {"id": "relaxation", "name": "放松训练", "description": "学习放松技巧"},
        {"id": "emotion_regulation", "name": "情绪调节", "description": "管理情绪波动"},
        {"id": "sleep", "name": "睡眠改善", "description": "改善睡眠质量"}
    ]
    return {"categories": categories}