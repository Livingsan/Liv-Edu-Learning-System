import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def run():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client['ai_learning_system']
    result = await db.courses.update_many({}, {'$set': {'is_published': True}})
    print(f'Modified {result.modified_count} courses')

asyncio.run(run())
