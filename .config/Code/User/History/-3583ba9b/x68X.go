package main

import (
	"fmt"
	"time"
)

func printNumbers(numbers int) {
	for i := 0; i < numbers; i++ {
		fmt.Println("number:", i)
		time.Sleep(300 * time.Millisecond)
	}
}

func main() {
	go printNumbers(3)
	fmt.Println("this prints first")
	time.Sleep(time.Second)
	fmt.Println("main done!")
}
