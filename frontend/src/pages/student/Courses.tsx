import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Filter, Star, Clock, Users, Play } from 'lucide-react';

const mockCourses = [
  { id: '1', title: 'Physics - First Secondary', description: 'Complete physics curriculum', shortDescription: 'Master physics fundamentals', thumbnailUrl: '', price: 300, discountPrice: 250, grade: 'first_secondary', durationHours: 40, lessonsCount: 30, enrollmentCount: 150, averageRating: 4.8, totalReviews: 45, isFree: false, isFeatured: true, teacher: { firstName: 'Ahmed', lastName: 'Hassan' } },
  { id: '2', title: 'Physics - Second Secondary', description: 'Advanced physics topics', shortDescription: 'Deep dive into physics', thumbnailUrl: '', price: 400, grade: 'second_secondary', durationHours: 50, lessonsCount: 40, enrollmentCount: 120, averageRating: 4.7, totalReviews: 38, isFree: false, isFeatured: true, teacher: { firstName: 'Mohamed', lastName: 'Ali' } },
  { id: '3', title: 'Physics - Third Secondary', description: 'Thanaweya Amma prep', shortDescription: 'Complete exam preparation', thumbnailUrl: '', price: 500, grade: 'third_secondary', durationHours: 60, lessonsCount: 50, enrollmentCount: 200, averageRating: 4.9, totalReviews: 62, isFree: false, isFeatured: true, teacher: { firstName: 'Khaled', lastName: 'Ibrahim' } },
];

const Courses: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');

  const filteredCourses = mockCourses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGrade = !selectedGrade || course.grade === selectedGrade;
    return matchesSearch && matchesGrade;
  });

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">All Courses</h1>
        <p className="text-gray-600 mt-1">Browse our comprehensive physics courses</p>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Search courses..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
        </div>
        <Select value={selectedGrade} onValueChange={setSelectedGrade}>
          <SelectTrigger className="w-[200px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filter by grade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Grades</SelectItem>
            <SelectItem value="first_secondary">First Secondary</SelectItem>
            <SelectItem value="second_secondary">Second Secondary</SelectItem>
            <SelectItem value="third_secondary">Third Secondary</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map((course) => (
          <Card key={course.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            <div className="relative bg-gradient-to-br from-blue-500 to-indigo-600 h-48 flex items-center justify-center">
              <span className="text-white text-4xl font-bold">P</span>
              {course.isFeatured && <Badge className="absolute top-2 left-2 bg-yellow-500">Featured</Badge>}
            </div>
            <CardHeader className="pb-2">
              <Badge variant="secondary" className="mb-2 w-fit">{course.grade?.replace('_', ' ')}</Badge>
              <h3 className="font-semibold text-lg">{course.title}</h3>
            </CardHeader>
            <CardContent className="pb-2">
              <p className="text-sm text-gray-600 mb-3">{course.shortDescription}</p>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <div className="flex items-center gap-1"><Clock className="h-4 w-4" /><span>{course.durationHours}h</span></div>
                <div className="flex items-center gap-1"><Play className="h-4 w-4" /><span>{course.lessonsCount} lessons</span></div>
                <div className="flex items-center gap-1"><Users className="h-4 w-4" /><span>{course.enrollmentCount}</span></div>
              </div>
              <div className="flex items-center gap-1 mt-2">
                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                <span className="text-sm font-medium">{course.averageRating}</span>
                <span className="text-sm text-gray-500">({course.totalReviews})</span>
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-primary">{course.discountPrice || course.price} EGP</span>
                {course.discountPrice && <span className="text-sm text-gray-500 line-through">{course.price} EGP</span>}
              </div>
              <Button size="sm" asChild><Link to={`/courses/${course.id}`}>View Details</Link></Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Courses;
